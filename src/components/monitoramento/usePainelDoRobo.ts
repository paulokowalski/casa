import { useCallback, useEffect, useRef, useState } from 'react';
import { mensagemDoErro } from '../../utils/erros';

/** Dias de histórico no gráfico; '0' = tudo. Acima de 31 dias a API manda o menor preço de cada dia. */
export type Periodo = '7' | '30' | '90' | '0';

/** Os robôs buscam de hora em hora ou mais; não adianta ler com mais frequência que isso. */
const ATUALIZAR_MS = 5 * 60_000;

/**
 * Painel de um robô de preços (Preços, Passagens): lê do período escolhido, relê a cada 5 minutos com a aba
 * visível e, se duas leituras se cruzarem (troca de período), vale só a última.
 * `buscar` precisa ser estável (função de módulo ou useCallback).
 */
export function usePainelDoRobo<T>(buscar: (dias: number) => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const seq = useRef(0);

  const ler = useCallback(() => {
    const minha = ++seq.current;
    buscar(Number(periodo))
      .then((d) => {
        if (minha !== seq.current) return;
        setDados(d);
        setErro(null);
      })
      .catch((e: unknown) => {
        if (minha === seq.current) setErro(mensagemDoErro(e));
      })
      .finally(() => {
        if (minha === seq.current) setCarregando(false);
      });
  }, [buscar, periodo]);

  useEffect(() => {
    ler();
    const timer = window.setInterval(() => {
      if (!document.hidden) ler();
    }, ATUALIZAR_MS);
    return () => window.clearInterval(timer);
  }, [ler]);

  return { dados, carregando, erro, periodo, setPeriodo, ler };
}
