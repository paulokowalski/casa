import type { TipoDeLancamento } from '../../types/financas';
import { MONTHS_PT } from '../../utils/format';
import { idxDaData, idxParaRef, partesData } from './parcelas';

export type DiasDoCartao = Pick<TipoDeLancamento, 'diaFechamento' | 'diaVencimento'>;

export interface OpcaoDeFatura {
  valor: string;
  rotulo: string;
}

const MESES_ATE_A_ULTIMA_OPCAO = 3;

const ultimoDiaDoMes = (ano: number, mes: number) => new Date(ano, mes, 0).getDate();

export const idxDaFatura = (fatura: string): number | null => idxDaData(`${fatura}-01`);

export function faturaDoIdx(idx: number): string {
  const { ano, mes } = idxParaRef(idx);
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

export function rotuloDaFatura(fatura: string): string {
  const partes = partesData(`${fatura}-01`);
  return partes ? `${MONTHS_PT[partes.mes - 1]} de ${partes.ano}` : '';
}

const comInicialMaiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

export function calcularPrimeiraFatura(dataCompra: string, cartao: DiasDoCartao | undefined): string | null {
  const compra = partesData(dataCompra);
  const mesDaCompra = idxDaData(dataCompra);
  if (!compra || mesDaCompra === null) return null;
  if (!cartao?.diaFechamento || !cartao.diaVencimento) return faturaDoIdx(mesDaCompra + 1);
  const fechaNoDia = Math.min(cartao.diaFechamento, ultimoDiaDoMes(compra.ano, compra.mes));
  const fechaEm = compra.dia < fechaNoDia ? mesDaCompra : mesDaCompra + 1;
  return faturaDoIdx(cartao.diaVencimento > cartao.diaFechamento ? fechaEm : fechaEm + 1);
}

export function opcoesDeFatura(dataCompra: string, atual: string): OpcaoDeFatura[] {
  const mesDaCompra = idxDaData(dataCompra);
  const doIntervalo =
    mesDaCompra === null
      ? []
      : Array.from({ length: MESES_ATE_A_ULTIMA_OPCAO + 1 }, (_, i) => faturaDoIdx(mesDaCompra + i));
  return [...new Set([...doIntervalo, atual])]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
    .map((valor) => ({ valor, rotulo: comInicialMaiuscula(rotuloDaFatura(valor)) }));
}
