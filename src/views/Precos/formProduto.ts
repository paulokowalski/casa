import type { ProdutoInput, ProdutoMonitorado } from '../../types/precos';
import { DIAS_PARA_COMPARAR } from '../../lib/valeComprar';
import { inteiro, reais } from '../../utils/numeroDigitado';

export interface Form {
  nome: string;
  ativo: boolean;
  termoBusca: string;
  deveConter: string;
  naoConter: string;
  precoAlvo: string;
  precoMinimo: string;
  quedaPct: string;
}

export const VAZIO: Form = {
  nome: '',
  ativo: true,
  termoBusca: '',
  deveConter: '',
  naoConter: '',
  precoAlvo: '',
  precoMinimo: '',
  quedaPct: '10',
};

export const emReais = (v: number | null) =>
  v === null ? '' : v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function doProduto(p: ProdutoMonitorado): Form {
  return {
    nome: p.nome,
    ativo: p.ativo,
    termoBusca: p.termoBusca,
    deveConter: p.deveConter.join(', '),
    naoConter: p.naoConter.join(', '),
    precoAlvo: emReais(p.precoAlvo),
    precoMinimo: emReais(p.precoMinimo),
    quedaPct: String(p.quedaPct),
  };
}

/** "iphone 17 pro max, 256gb" -> ["iphone 17 pro max", "256gb"] */
const termos = (t: string) =>
  t
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export type Erros = Partial<Record<keyof Form, string>>;

export function errosDoForm(f: Form): Erros {
  const e: Erros = {};
  const alvo = reais(f.precoAlvo);
  const minimo = reais(f.precoMinimo);
  if (alvo !== null && !(alvo > 0)) e.precoAlvo = 'Valor inválido. Ex.: 8.999,90';
  if (minimo !== null && !(minimo > 0)) e.precoMinimo = 'Valor inválido. Ex.: 5.000';
  else if (minimo !== null && alvo !== null && alvo > 0 && minimo >= alvo)
    e.precoMinimo = 'Precisa ser menor que o alvo';
  const queda = inteiro(f.quedaPct);
  if (queda !== null && (Number.isNaN(queda) || queda < 1 || queda > 90)) e.quedaPct = 'Número inteiro de 1 a 90';
  return e;
}

export function sugestaoDeAlvo(
  produto: ProdutoMonitorado | null,
  f: Form,
): { menor: number; jaEhOAlvo: boolean } | null {
  const faixa = produto?.resumo?.noventaDias;
  if (!faixa || faixa.dias < DIAS_PARA_COMPARAR) return null;
  const minimo = reais(f.precoMinimo);
  if (minimo !== null && faixa.menor <= minimo) return null;
  return { menor: faixa.menor, jaEhOAlvo: reais(f.precoAlvo) === faixa.menor };
}

export function paraInput(f: Form): ProdutoInput {
  return {
    nome: f.nome.trim(),
    ativo: f.ativo,
    termoBusca: f.termoBusca.trim(),
    deveConter: termos(f.deveConter),
    naoConter: termos(f.naoConter),
    precoAlvo: reais(f.precoAlvo),
    precoMinimo: reais(f.precoMinimo),
    quedaPct: inteiro(f.quedaPct) ?? 10,
  };
}
