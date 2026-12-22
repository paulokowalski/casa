import type { ArDia, ArPonto } from '../../types/arCondicionado';
import { datasDoPeriodo, type Periodo } from './filtroDePeriodo';
import type { Linha } from './periodos';
import { formatDateBR } from '../../utils/format';

export const MAXIMO_DE_DIAS_NA_POTENCIA = 10;
const HORAS_DO_DIA = 24;

export const cabeNaPotencia = (periodo: Periodo) => datasDoPeriodo(periodo).length <= MAXIMO_DE_DIAS_NA_POTENCIA;

const doAparelho = (dia: ArDia, aparelho: string) =>
  dia.aparelhos.filter((a) => aparelho === 'todos' || a.resumo.aparelho === aparelho);

export function potenciaPorMinuto(dia: ArDia, aparelho: string): Linha[] {
  const porHorario = new Map<string, Linha>();
  for (const { resumo, pontos } of doAparelho(dia, aparelho))
    for (const { horario, potencia } of pontos) {
      const linha = porHorario.get(horario) ?? { quando: horario };
      porHorario.set(horario, potencia === null ? linha : { ...linha, [resumo.aparelho]: potencia });
    }
  return [...porHorario.values()].sort((a, b) => String(a.quando).localeCompare(String(b.quando)));
}

function mediaDaHora(pontos: ArPonto[], hora: number): number | null {
  const medidos = pontos
    .filter((p) => Number(p.horario.slice(0, 2)) === hora)
    .map((p) => p.potencia)
    .filter((w) => w !== null);
  return medidos.length === 0 ? null : Math.round(medidos.reduce((soma, w) => soma + w, 0) / medidos.length);
}

export const potenciaPorHora = (dias: ArDia[], aparelho: string): Linha[] =>
  dias.flatMap((dia) =>
    Array.from({ length: HORAS_DO_DIA }, (_, hora) => {
      const medias = doAparelho(dia, aparelho)
        .map((a): [string, number | null] => [a.resumo.aparelho, mediaDaHora(a.pontos, hora)])
        .filter((par): par is [string, number] => par[1] !== null);
      return { quando: `${formatDateBR(dia.data).slice(0, 5)} ${hora}h`, ...Object.fromEntries(medias) };
    }),
  );

export const temPotencia = (linhas: Linha[]) => linhas.some((linha) => Object.keys(linha).length > 1);
