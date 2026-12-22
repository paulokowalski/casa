import type { FaturaDoCartao, ParcelaDaFatura } from '../../../types/cartoes';
import { MONTHS_PT } from '../../../utils/format';

export const chave = (ano: number, mes: number) => ano * 12 + mes;
/** Chave do mês de `hoje`, calculada na hora: o PWA aberto de um mês para o outro não fica no mês velho. */
export const chaveAtual = (hoje = new Date()) => chave(hoje.getFullYear(), hoje.getMonth() + 1);
export const ALTURA_BARRAS = 140;
export const POR_PAGINA = [10, 25, 50];

export type Tipo = 'todas' | 'parceladas' | 'avista' | 'estornos';

export function doTipo(p: ParcelaDaFatura, tipo: Tipo): boolean {
  if (tipo === 'parceladas') return p.numeroParcelas > 1;
  if (tipo === 'avista') return p.numeroParcelas <= 1;
  if (tipo === 'estornos') return p.valor < 0;
  return true;
}

export const nomeMes = (mes: number) => MONTHS_PT[mes - 1];
export const parcelas = (n: number) => `${n} ${n === 1 ? 'parcela' : 'parcelas'}`;
export const somar = (lista: { total: number }[]) => lista.reduce((t, f) => t + f.total, 0);
export const somarValores = (lista: ParcelaDaFatura[]) => lista.reduce((t, p) => t + p.valor, 0);
export function vencimento(ano: number, mes: number, dia: number | null): string | null {
  if (!dia) return null;
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const d = String(Math.min(dia, ultimoDia)).padStart(2, '0');
  return `${d}/${String(mes).padStart(2, '0')}/${ano}`;
}

export function mesInicial(faturas: FaturaDoCartao[], hoje = new Date()): { ano: number; mes: number } {
  const agora = chaveAtual(hoje);
  const atual = faturas.find((f) => chave(f.ano, f.mes) === agora);
  const proxima = [...faturas].reverse().find((f) => chave(f.ano, f.mes) > agora);
  const escolhida = atual ?? proxima ?? faturas[0];
  return { ano: escolhida.ano, mes: escolhida.mes };
}

export function mesDaAbertura(
  faturas: FaturaDoCartao[],
  mostrada: { ano: number; mes: number } | null,
  hoje = new Date(),
): { ano: number; mes: number } {
  const existe = faturas.some((f) => f.ano === mostrada?.ano && f.mes === mostrada.mes);
  return mostrada && existe ? { ano: mostrada.ano, mes: mostrada.mes } : mesInicial(faturas, hoje);
}

/** Mês que abre ao escolher um ano: o mês de hoje, se o ano for o atual e tiver fatura; senão o primeiro com fatura. */
export function mesAoEscolherAno(faturas: FaturaDoCartao[], ano: number, hoje = new Date()): number {
  const meses = faturas.filter((f) => f.ano === ano).map((f) => f.mes);
  const mesDeHoje = hoje.getMonth() + 1;
  return ano === hoje.getFullYear() && meses.includes(mesDeHoje) ? mesDeHoje : Math.min(...meses);
}
