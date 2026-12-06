import type { FaturaDoCartao, ParcelaDaFatura } from '../../../types/cartoes';
import { MONTHS_PT } from '../../../utils/format';

const hoje = new Date();
export const ANO_ATUAL = hoje.getFullYear();
export const MES_ATUAL = hoje.getMonth() + 1;
export const chave = (ano: number, mes: number) => ano * 12 + mes;
export const CHAVE_ATUAL = chave(ANO_ATUAL, MES_ATUAL);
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
export const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function vencimento(ano: number, mes: number, dia: number | null): string | null {
  if (!dia) return null;
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const d = String(Math.min(dia, ultimoDia)).padStart(2, '0');
  return `${d}/${String(mes).padStart(2, '0')}/${ano}`;
}

export function mesInicial(faturas: FaturaDoCartao[]): { ano: number; mes: number } {
  const atual = faturas.find((f) => chave(f.ano, f.mes) === CHAVE_ATUAL);
  const proxima = [...faturas].reverse().find((f) => chave(f.ano, f.mes) > CHAVE_ATUAL);
  const escolhida = atual ?? proxima ?? faturas[0];
  return { ano: escolhida.ano, mes: escolhida.mes };
}
