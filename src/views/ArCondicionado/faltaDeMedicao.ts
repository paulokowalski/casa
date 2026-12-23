import type { ArResumoDia } from '../../types/arCondicionado';
import { minutosLegivel } from '../Servidor/formatos';
import { datasDoPeriodo, type Periodo } from './filtroDePeriodo';

const MINUTOS_POR_HORA = 60;
export const MINUTOS_DO_DIA = 1440;
const MENOR_FALTA_DO_DIA = 30;

export interface MomentoDaLeitura {
  data: string;
  minutos: number;
}

export interface FaltaDeMedicao {
  aparelho: string;
  nome: string;
  minutos: number;
}

export const momentoDe = (quando: Date, data: string): MomentoDaLeitura => ({
  data,
  minutos: quando.getHours() * MINUTOS_POR_HORA + quando.getMinutes(),
});

export function faltaDoDia(resumo: ArResumoDia | undefined, esperado: number): number {
  const falta = resumo ? Math.max(0, esperado - resumo.minutosComDados) + resumo.minutosSemPotencia : esperado;
  return falta < MENOR_FALTA_DO_DIA ? 0 : falta;
}

function faltaDoAparelho(dias: ArResumoDia[], periodo: Periodo, agora: MomentoDaLeitura): number {
  const porData = new Map(dias.map((d) => [d.data, d]));
  const primeira = [...porData.keys()].sort()[0];
  const esperadoEm = (data: string) => (data === agora.data ? agora.minutos : MINUTOS_DO_DIA);
  return datasDoPeriodo(periodo)
    .filter((data) => data >= primeira)
    .reduce((soma, data) => soma + faltaDoDia(porData.get(data), esperadoEm(data)), 0);
}

export function faltasDeMedicao(dias: ArResumoDia[], periodo: Periodo, agora: MomentoDaLeitura): FaltaDeMedicao[] {
  const queMedem = new Map(dias.filter((d) => d.kwh !== null).map((d) => [d.aparelho, d.nome]));
  return [...queMedem]
    .map(([aparelho, nome]) => ({
      aparelho,
      nome,
      minutos: faltaDoAparelho(
        dias.filter((d) => d.aparelho === aparelho),
        periodo,
        agora,
      ),
    }))
    .filter((f) => f.minutos > 0);
}

export function textoDasFaltas(faltas: FaltaDeMedicao[]): string | null {
  if (faltas.length === 0) return null;
  const partes = faltas.map((f) => `${minutosLegivel(f.minutos)} em ${f.nome}`);
  const lista = new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(partes);
  return `Sem medição por ${lista}: o consumo real pode ser maior.`;
}
