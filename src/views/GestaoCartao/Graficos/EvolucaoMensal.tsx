import { Box, Skeleton, Stack } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type LabelProps,
} from 'recharts';
import { SectionCard } from '../../../components/ui/SectionCard';
import { compactNumber, axisProps, gridProps, tooltipProps, yAxisProps } from '../../../components/charts/chartTheme';
import { useGestaoCartao } from '../../../contexts/GestaoCartaoContext';
import { colors } from '../../../styles/colors';
import { palette, tones } from '../../../styles/tokens';
import { formatCurrency } from '../../../utils/format';
import { LegendaGrafico } from '../../../components/charts/LegendaGrafico';

const valorNoTopo =
  (indice: number | null, cor: string, prefixo = '') =>
  (p: LabelProps) =>
    (indice === null || p.index === indice) && p.value ? (
      <text
        x={Number(p.x) + Number(p.width) / 2}
        y={Number(p.y) - 6}
        textAnchor="middle"
        fontSize={11}
        fontWeight={600}
        fill={cor}
      >
        {prefixo}
        {compactNumber(Number(p.value))}
      </text>
    ) : null;

export function EvolucaoMensal() {
  const { analise, loading } = useGestaoCartao();
  return (
    <SectionCard
      title="Evolução mensal"
      subtitle="Últimos 12 meses"
      action={
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
          <LegendaGrafico cor={colors.chart.primary} texto="Gasto" />
          {analise?.media6 ? <LegendaGrafico cor={palette.gray[400]} texto="Média 6m" tracejado /> : null}
          {analise?.orcamento ? <LegendaGrafico cor={tones.error.solid} texto="Orçamento" tracejado /> : null}
        </Stack>
      }
    >
      {loading || !analise ? (
        <Skeleton variant="rounded" height={250} />
      ) : (
        <Box sx={{ height: { xs: 250, lg: 330 } }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analise.serie12} margin={{ top: 20, right: 4, left: -8, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="rotulo" {...axisProps} interval="preserveStartEnd" minTickGap={4} fontSize={11} />
              <YAxis {...yAxisProps} width={44} tickFormatter={compactNumber} />
              <Tooltip {...tooltipProps} formatter={(v) => [formatCurrency(Number(v)), 'Gasto']} />
              {analise.orcamento && (
                <ReferenceLine
                  zIndex={250}
                  y={analise.orcamento.valor}
                  stroke={tones.error.solid}
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                />
              )}
              {analise.media6 && (
                <ReferenceLine
                  zIndex={250}
                  y={analise.media6}
                  stroke={palette.gray[400]}
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                />
              )}
              <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {analise.serie12.map((s) => (
                  <Cell key={s.idx} fill={s.atual ? colors.chart.primary : colors.chart.primarySoft} />
                ))}
                <LabelList dataKey="valor" content={valorNoTopo(11, palette.brand[700])} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}
