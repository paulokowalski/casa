import { MONTHS_SHORT_PT } from '../../../utils/format';
import type { Hoje, SolarAno, SolarMes } from './tipos';

export interface BarraDoAno {
  mes: string;
  atual: number | null;
  anterior: number;
}

export const economiaNoMes = (solarMes: SolarMes | null, tarifa: number): number | null =>
  solarMes ? solarMes.acumulado * tarifa : null;

export const economiaNoAno = (solarAno: SolarAno | null, tarifa: number): number | null =>
  solarAno ? solarAno.atual.reduce((soma, valor) => soma + valor, 0) * tarifa : null;

export const variacaoNoAno = (solarAno: SolarAno | null): number | null =>
  solarAno && solarAno.ytdAnterior > 0 ? (solarAno.ytdAtual - solarAno.ytdAnterior) / solarAno.ytdAnterior : null;

export const barrasDoAno = (solarAno: SolarAno | null, mesAtual: number): BarraDoAno[] =>
  solarAno
    ? MONTHS_SHORT_PT.map((mes, indice) => ({
        mes,
        atual: indice < mesAtual ? solarAno.atual[indice] : null,
        anterior: solarAno.anterior[indice],
      }))
    : [];

export const primeiroNome = (nome: string | undefined): string | undefined => nome?.trim().split(/\s+/)[0];

export const dataPorExtenso = ({ ano, mes, dia }: Pick<Hoje, 'ano' | 'mes' | 'dia'>): string =>
  new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
