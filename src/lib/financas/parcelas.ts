import type { CompraInput, Parcela } from '../../types/financas';
import { MONTHS_PT, MONTHS_SHORT_PT } from '../../utils/format';

export interface MesRef {
  ano: number;
  mes: number;
}

export const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export function mesIdx(ref: MesRef): number {
  return ref.ano * 12 + (ref.mes - 1);
}

export function idxParaRef(idx: number): MesRef {
  return { ano: Math.floor(idx / 12), mes: (idx % 12) + 1 };
}

export function partesData(data: string): { ano: number; mes: number; dia: number } | null {
  if (!data) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(data);
  if (!m) return null;
  return { ano: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
}

export function idxDaData(data: string): number | null {
  const p = partesData(data);
  return p ? p.ano * 12 + (p.mes - 1) : null;
}

export function rotuloMes(idx: number, anoRef?: number): string {
  const r = idxParaRef(idx);
  const abrev = MONTHS_SHORT_PT[r.mes - 1];
  if (anoRef !== undefined && r.ano !== anoRef) return `${abrev}/${String(r.ano).slice(-2)}`;
  return abrev;
}

export function rotuloMesAno(idx: number): string {
  const r = idxParaRef(idx);
  return `${MONTHS_SHORT_PT[r.mes - 1]}/${String(r.ano).slice(-2)}`;
}

export function rotuloMesLongo(idx: number): string {
  const r = idxParaRef(idx);
  return `${MONTHS_PT[r.mes - 1]}/${r.ano}`;
}

export function nomeMes(mes: number): string {
  return MONTHS_PT[mes - 1] ?? '';
}

export function valorParcelaDe(valorProduto: number, numeroParcelas: number): number {
  const n = Math.max(1, numeroParcelas || 1);
  const centavos = Math.round(Number(valorProduto || 0) * 100);
  return Math.trunc(centavos / n) / 100;
}

export function arred(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Como a API divide: todas as parcelas com o valor truncado e os centavos que sobram na primeira. */
export function valorDaParcela(valorProduto: number, numeroParcelas: number, numero: number): number {
  const n = Math.max(1, numeroParcelas || 1);
  const vp = valorParcelaDe(valorProduto, n);
  if (numero !== 1) return vp;
  return (Math.round(Number(valorProduto || 0) * 100) - Math.round(vp * 100) * (n - 1)) / 100;
}

/** Soma das primeiras `quantas` parcelas, com os centavos da primeira. */
export function valorDasPrimeiras(valorProduto: number, numeroParcelas: number, quantas: number): number {
  const n = Math.max(1, numeroParcelas || 1);
  const k = Math.max(0, Math.min(n, quantas));
  if (k === 0) return 0;
  return arred(Number(valorProduto || 0) - valorParcelaDe(valorProduto, n) * (n - k));
}

export function somar(lista: number[]): number {
  return arred(lista.reduce((a, b) => a + b, 0));
}

export function normalizar(texto: string | undefined | null): string {
  return String(texto ?? '')
    .trim()
    .toUpperCase();
}

const REGEX_CANCELADA = /\s*\[CANCELADA (\d+)\/(\d+)(?: DE (\d+,\d{2}))?\]\s*$/i;

export interface InfoCancelamento {
  nomeBase: string;
  pagas: number;
  totalOriginal: number;
  /** Valor da compra antes do cancelamento; nulo nas marcações antigas, que não guardavam o valor. */
  valorOriginal: number | null;
}

export function lerCancelamento(nome: string): InfoCancelamento | null {
  const m = REGEX_CANCELADA.exec(nome || '');
  if (!m) return null;
  return {
    nomeBase: (nome || '').replace(REGEX_CANCELADA, '').trim(),
    pagas: Number(m[1]),
    totalOriginal: Number(m[2]),
    valorOriginal: m[3] ? Number(m[3].replace(',', '.')) : null,
  };
}

export function nomeSemMarcacao(nome: string): string {
  return (nome || '').replace(REGEX_CANCELADA, '').trim();
}

/** Nome para ler (PDF, avisos): sem a marcação técnica e, se cancelada, com "(cancelada p/t)" no fim. */
export function nomeLegivel(nome: string): string {
  const cancel = lerCancelamento(nome);
  const limpo = nomeSemMarcacao(nome);
  return cancel ? `${limpo} (cancelada ${cancel.pagas}/${cancel.totalOriginal})` : limpo;
}

export function nomeComCancelamento(
  nome: string,
  pagas: number,
  totalOriginal: number,
  valorOriginal: number | null = null,
): string {
  const valor = valorOriginal === null ? '' : ` DE ${valorOriginal.toFixed(2).replace('.', ',')}`;
  return `${nomeSemMarcacao(nome)} [CANCELADA ${pagas}/${totalOriginal}${valor}]`;
}

export interface ResumoCancelamento {
  totalOriginal: number;
  valorOriginal: number;
  /** Valor de cada parcela da compra original (a primeira leva os centavos que sobram). */
  valorParcela: number;
  /** O que foi cobrado nas parcelas pagas. */
  valorPago: number;
  /** O que deixa de ser cobrado. */
  valorRemovido: number;
}

/** Valor da compra antes do cancelamento: o guardado na marcação ou, nas marcações antigas, refeito pela parcela. */
function valorOriginalDe(p: Parcela, info: InfoCancelamento | null): number {
  if (!info) return Number(p.valorTotal) || 0;
  if (info.valorOriginal !== null) return info.valorOriginal;
  const vp = valorParcelaDe(p.valorTotal, p.numeroTotalParcela);
  return arred(Number(p.valorTotal || 0) + vp * (info.totalOriginal - p.numeroTotalParcela));
}

export function resumoDoCancelamento(p: Parcela, pagas: number): ResumoCancelamento {
  const info = lerCancelamento(p.nomeCompra);
  const totalOriginal = info ? info.totalOriginal : p.numeroTotalParcela;
  const valorOriginal = valorOriginalDe(p, info);
  const valorPago = valorDasPrimeiras(valorOriginal, totalOriginal, pagas);
  return {
    totalOriginal,
    valorOriginal,
    valorParcela: valorParcelaDe(valorOriginal, totalOriginal),
    valorPago,
    valorRemovido: arred(valorOriginal - valorPago),
  };
}

export function parcelasVencidasAte(primeiraFatura: string, numeroParcelas: number, ateIdx: number): number {
  const primeira = idxDaData(`${primeiraFatura}-01`);
  if (primeira === null) return 0;
  const vencidas = ateIdx - primeira + 1;
  return Math.max(0, Math.min(numeroParcelas, vencidas));
}

export function montarCancelamento(
  p: Parcela,
  pagas: number,
  tipoLancamentoId: string,
  categoriaId: string | null,
): CompraInput {
  const r = resumoDoCancelamento(p, pagas);
  return {
    nomeProduto: nomeComCancelamento(p.nomeCompra, pagas, r.totalOriginal, r.valorOriginal),
    valorProduto: r.valorPago,
    dataCompra: p.dataCompra,
    primeiraFatura: p.primeiraFatura,
    numeroParcelas: pagas,
    nomePessoaCompra: p.nomePessoa,
    tipoLancamentoId,
    categoriaId,
  };
}

export function montarReversao(p: Parcela, tipoLancamentoId: string, categoriaId: string | null): CompraInput | null {
  const info = lerCancelamento(p.nomeCompra);
  if (!info) return null;
  return {
    nomeProduto: nomeSemMarcacao(p.nomeCompra),
    valorProduto: valorOriginalDe(p, info),
    dataCompra: p.dataCompra,
    primeiraFatura: p.primeiraFatura,
    numeroParcelas: info.totalOriginal,
    nomePessoaCompra: p.nomePessoa,
    tipoLancamentoId,
    categoriaId,
  };
}

/** Ordena pela data da compra, da mais recente para a mais antiga; no mesmo dia, pelo nome da compra. */
export function ordenarPorDataCompra(parcelas: readonly Parcela[]): Parcela[] {
  // Só o dia conta: com e sem hora no mesmo dia, quem desempata é o nome.
  const dia = (p: Parcela) => (p.dataCompra ?? '').slice(0, 10);
  return [...parcelas].sort(
    (a, b) => dia(b).localeCompare(dia(a)) || a.nomeCompra.localeCompare(b.nomeCompra, 'pt-BR'),
  );
}
