import { dica, palette, radius, surface, text } from '../../styles/tokens';

export const axisTick = { fill: text.muted, fontSize: 12 };

export const axisProps = {
  tick: axisTick,
  tickLine: false,
  axisLine: { stroke: surface.border },
} as const;

export const yAxisProps = {
  tick: axisTick,
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = {
  strokeDasharray: '3 3',
  stroke: palette.gray[100],
  vertical: false,
} as const;

/**
 * Dica padrão dos gráficos. `backgroundColor` (e não `background`): o Recharts já põe `backgroundColor: #fff` por
 * baixo e, com as duas propriedades, o React às vezes deixava o fundo branco com o texto claro por cima.
 * `itemStyle` com a cor do texto: a cor da série (ex.: cinza escuro do ano anterior) sumia no fundo escuro.
 */
export const tooltipProps = {
  contentStyle: {
    backgroundColor: dica.fundo,
    border: `1px solid ${dica.borda}`,
    borderRadius: radius.md,
    boxShadow: dica.sombra,
    fontSize: 13,
    color: dica.texto,
  },
  labelStyle: { color: dica.textoSuave, fontWeight: 500, marginBottom: 4 },
  itemStyle: { color: dica.texto },
  cursor: { fill: palette.gray[100], opacity: 0.6 },
  itemSorter: () => 0,
} as const;

export const compactNumber = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k` : String(Math.round(v));
