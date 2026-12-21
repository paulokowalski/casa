import { colors } from '../../styles/colors';
import { formatCurrency, formatDateBR } from '../../utils/format';
import { graus } from '../Servidor/formatos';
import { custoEmReais } from './apoio';
import type { Medida } from './periodos';

export const grauOuTraco = (v: number | null) => (v === null ? '—' : graus(v));

export const corDaSerie = (i: number) => colors.chart.series[i % colors.chart.series.length];

export const kwhLegivel = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('pt-BR')} kWh`);

/** Custo abaixo do consumo do dia; sem consumo medido, nada. */
export const custoDoDia = (kwh: number | null, tarifa: number) =>
  kwh === null ? undefined : formatCurrency(custoEmReais(kwh, tarifa) ?? 0);

export const quandoDoDia = (data: string, hoje: string) => (data === hoje ? 'hoje' : `em ${formatDateBR(data)}`);

export const tituloDoDia = (data: string, hoje: string) => (data === hoje ? 'Hoje' : formatDateBR(data));

export const legendaDasFaixas = (faixas: unknown[]) =>
  faixas.length > 0 ? ' · faixas vermelhas = compressor no máximo' : '';

export const grauDoEixo = (v: number) => `${(Math.round(v * 10) / 10).toLocaleString('pt-BR')}°`;

/** O ar escolhido, ou todos quando ele não está mais na lista. */
export const aparelhoDaEscolha = (nomes: [string, string][], escolhido: string) =>
  nomes.some(([id]) => id === escolhido) ? escolhido : 'todos';

export const aparelhosVisiveis = (nomes: [string, string][], aparelho: string) =>
  aparelho === 'todos' ? nomes : nomes.filter(([id]) => id === aparelho);

export const tituloDoGraficoDoConsumo = (medida: Medida, aparelho: string) =>
  (medida === 'kwh' ? 'kWh' : 'Horas ligado') + (aparelho === 'todos' ? ', somando os ares' : '');

export const tituloDaListaDoConsumo = (medida: Medida) =>
  medida === 'kwh' ? 'Quem mais consome' : 'Quem mais fica ligado';

export const valorDoEixoDoConsumo = (medida: Medida, v: number) => (medida === 'kwh' ? String(v) : `${v}h`);

export const colunaDaHora = (h: number) => (h % 3 === 0 ? `${h}h` : '');

export const celulaDaHora = (nome: string, h: number, p: number | null) => ({
  titulo: `${nome} · ${h}h: ${p === null ? 'sem leitura' : `${p}% ligado`}`,
  rotulo: `${h}h: ${p === null ? 'sem leitura' : `${p}%`}`,
});

export const totalDaBarra = (total: unknown) =>
  typeof total === 'number' ? total.toLocaleString('pt-BR', { maximumFractionDigits: total < 100 ? 1 : 0 }) : '';
