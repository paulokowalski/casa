import { Box } from '@mui/material';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Número em pt-BR dentro de um texto: "R$ 4.812,40", "18,4 kWh", "52 °C". Não pega hora, data nem IP. */
const NUMERO = /\d[\d.]*(?:,\d+)?/;
const PT_BR = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/;

interface Partes {
  antes: string;
  alvo: number;
  depois: string;
  casas: number;
  milhar: boolean;
}

function partes(texto: string): Partes | null {
  if (/[/:]/.test(texto)) return null;
  const m = NUMERO.exec(texto);
  if (!m || !PT_BR.test(m[0])) return null;
  const alvo = Number(m[0].replaceAll('.', '').replace(',', '.'));
  if (!Number.isFinite(alvo) || alvo === 0) return null;
  return {
    antes: texto.slice(0, m.index),
    alvo,
    depois: texto.slice(m.index + m[0].length),
    casas: m[0].split(',')[1]?.length ?? 0,
    milhar: m[0].includes('.'),
  };
}

const semMovimento = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Mostra o valor contando a partir de zero só na primeira vez que um número aparece. Depois disso, as
 * atualizações (ex.: as telas do Servidor, que leem a cada poucos segundos) trocam o valor direto, sem recontar.
 * Só anima texto com um número em pt-BR; o resto (componentes, datas, horas) aparece como veio.
 */
export function ValorAnimado({ valor, duracao = 900 }: Readonly<{ valor: ReactNode; duracao?: number }>) {
  const texto = typeof valor === 'string' || typeof valor === 'number' ? String(valor) : null;
  const p = texto === null ? null : partes(texto);
  const animavel = p !== null && !semMovimento();
  const jaAnimou = useRef(false);
  // Começa em 0 quando já nasce com número: o valor final não aparece antes da contagem.
  const [t, setT] = useState(animavel ? 0 : 1);

  // useLayoutEffect: zera antes de pintar quando o número chega depois (ex.: "—" enquanto carrega).
  useLayoutEffect(() => {
    if (!animavel || jaAnimou.current) return;
    jaAnimou.current = true;
    let terminou = false;
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const x = Math.min(1, (agora - inicio) / duracao);
      setT(1 - Math.pow(1 - x, 3));
      if (x < 1) quadro = requestAnimationFrame(passo);
      else terminou = true;
    };
    setT(0);
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      // Desmontado no meio (ou o StrictMode refazendo o efeito): a próxima montagem anima de novo.
      if (!terminou) jaAnimou.current = false;
    };
  }, [animavel, duracao]);

  if (!p || !animavel || t >= 1) return <>{valor}</>;
  const atual = (p.alvo * t).toLocaleString('pt-BR', {
    minimumFractionDigits: p.casas,
    maximumFractionDigits: p.casas,
    useGrouping: p.milhar,
  });
  return (
    <>
      <span aria-hidden="true">{`${p.antes}${atual}${p.depois}`}</span>
      <Box
        component="span"
        sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
      >
        {texto}
      </Box>
    </>
  );
}
