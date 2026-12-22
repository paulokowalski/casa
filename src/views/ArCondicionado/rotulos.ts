import { colors } from '../../styles/colors';
import { graus } from '../Servidor/formatos';
import type { Medida } from './periodos';

export const grauOuTraco = (v: number | null) => (v === null ? '—' : graus(v));

export const corDaSerie = (i: number) => colors.chart.series[i % colors.chart.series.length];

export const legendaDasFaixas = (faixas: unknown[]) =>
  faixas.length > 0 ? ' · faixas vermelhas = compressor no máximo' : '';

export const grauDoEixo = (v: number) => `${(Math.round(v * 10) / 10).toLocaleString('pt-BR')}°`;

/** O ar escolhido, ou todos quando ele não está mais na lista. */
export const aparelhoDaEscolha = (nomes: [string, string][], escolhido: string) =>
  nomes.some(([id]) => id === escolhido) ? escolhido : 'todos';

export const aparelhosVisiveis = (nomes: [string, string][], aparelho: string) =>
  aparelho === 'todos' ? nomes : nomes.filter(([id]) => id === aparelho);

export const tituloDoGraficoDoConsumo = (medida: Medida, eixo: 'dia' | 'hora', periodo: string) =>
  `${medida === 'kwh' ? 'kWh' : 'Horas ligado'} por ${eixo} · ${periodo}`;

export const tituloDaListaDoConsumo = (medida: Medida) =>
  medida === 'kwh' ? 'Quem mais consome' : 'Quem mais fica ligado';

export const valorDoEixoDoConsumo = (medida: Medida, v: number) =>
  v.toLocaleString('pt-BR') + (medida === 'kwh' ? '' : 'h');

export const colunaDaHora = (h: number) => (h % 3 === 0 ? `${h}h` : '');

export const celulaDaHora = (nome: string, h: number, p: number | null) => ({
  titulo: `${nome} · ${h}h: ${p === null ? 'sem leitura' : `${p}% ligado`}`,
  rotulo: `${h}h: ${p === null ? 'sem leitura' : `${p}%`}`,
});

const MENOR_TOTAL_COM_UMA_CASA = 0.05;

export function totalDaBarra(total: unknown): string {
  if (typeof total !== 'number') return '';
  if (total > 0 && total < MENOR_TOTAL_COM_UMA_CASA) return '';
  return total.toLocaleString('pt-BR', { maximumFractionDigits: total < 100 ? 1 : 0 });
}
