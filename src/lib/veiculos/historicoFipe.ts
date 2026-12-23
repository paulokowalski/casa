import type { PontoFipe } from '../../types/veiculos';

export interface VariacaoFipe {
  meses: number;
  percentual: number;
  diferenca: number;
  mediaMensal: number;
}

const MES_DE_REFERENCIA = /^(0[1-9]|1[0-2])\/(\d{4})$/;
const MESES_NO_ANO = 12;
const MESES_DE_ATRASO = 2;

function numeroDoMes(mesReferencia: string): number | null {
  const partes = MES_DE_REFERENCIA.exec(mesReferencia);
  return partes ? Number(partes[2]) * MESES_NO_ANO + Number(partes[1]) : null;
}

function pontosEmOrdem(historico: readonly PontoFipe[]) {
  return historico
    .flatMap((ponto) => {
      const mes = numeroDoMes(ponto.mesReferencia);
      return mes === null || ponto.valor <= 0 ? [] : [{ mes, ponto }];
    })
    .sort((a, b) => a.mes - b.mes);
}

export function ultimos12Meses(historico: readonly PontoFipe[]): PontoFipe[] {
  const pontos = pontosEmOrdem(historico);
  const ultimoMes = pontos.at(-1)?.mes ?? 0;
  return pontos.filter(({ mes }) => mes >= ultimoMes - MESES_NO_ANO).map(({ ponto }) => ponto);
}

export function mesesDeHistorico(historico: readonly PontoFipe[]): number {
  const pontos = pontosEmOrdem(historico);
  return pontos.length === 0 ? 0 : pontos[pontos.length - 1].mes - pontos[0].mes;
}

export function variacaoFipe(historico: readonly PontoFipe[]): VariacaoFipe | null {
  const pontos = ultimos12Meses(historico);
  const meses = mesesDeHistorico(pontos);
  if (meses === 0) return null;
  const inicio = pontos[0].valor;
  const diferenca = pontos[pontos.length - 1].valor - inicio;
  return { meses, percentual: (diferenca / inicio) * 100, diferenca, mediaMensal: diferenca / meses };
}

export function fipeAtrasada(mesReferencia: string | null, hoje: string): boolean {
  const referencia = mesReferencia === null ? null : numeroDoMes(mesReferencia);
  const [ano, mes] = hoje.split('-').map(Number);
  return referencia !== null && ano * MESES_NO_ANO + mes - referencia >= MESES_DE_ATRASO;
}

export const textoDosMeses = (meses: number): string => `${meses} ${meses === 1 ? 'mês' : 'meses'}`;
