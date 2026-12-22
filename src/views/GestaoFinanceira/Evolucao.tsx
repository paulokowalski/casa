import { Box, Skeleton, Typography, Stack } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { compactNumber, axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { chartPalette, palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { LegendaGrafico } from '../../components/charts/LegendaGrafico';

const COR = {
  contas: palette.brand[600],
  contasSoft: palette.brand[200],
  cartao: chartPalette[1],
  cartaoSoft: palette.warning[200],
};

export function Evolucao() {
  const { visao: v, loading } = useGestaoFinanceira();
  const ultimo = v?.serie.length ? v.serie.length - 1 : -1;

  return (
    <SectionCard
      title="Evolução mês a mês"
      subtitle="Contas fixas + cartão nos últimos 12 meses"
      action={
        <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap' }}>
          <LegendaGrafico cor={COR.contas} texto="Contas fixas" />
          <LegendaGrafico cor={COR.cartao} texto="Cartão" />
          {v?.renda ? <LegendaGrafico cor={palette.success[600]} texto="Renda" tracejado /> : null}
        </Stack>
      }
      sx={{ height: '100%' }}
    >
      {loading && !v ? (
        <Skeleton variant="rounded" height={280} />
      ) : !v ? null : (
        <Box sx={{ height: { xs: 250, lg: 360 } }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={v.serie} margin={{ top: 16, right: 4, left: -8, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="rotulo" {...axisProps} interval="preserveStartEnd" minTickGap={4} fontSize={11} />
              <YAxis
                {...yAxisProps}
                width={48}
                tickFormatter={compactNumber}
                domain={[0, (max: number) => Math.ceil((Math.max(max, (v.renda ?? 0) * 1.02) || 1) / 5000) * 5000]}
              />
              <Tooltip
                {...tooltipProps}
                formatter={(valor, nome) => [
                  formatCurrency(Number(valor)),
                  nome === 'contas' ? 'Contas fixas' : 'Cartão',
                ]}
              />
              {v.renda ? (
                <ReferenceLine
                  zIndex={250}
                  y={v.renda}
                  stroke={palette.success[600]}
                  strokeDasharray="6 4"
                  strokeWidth={1.5}
                />
              ) : null}
              <Bar dataKey="contas" stackId="t" maxBarSize={40}>
                {v.serie.map((p, i) => (
                  <Cell key={p.idx} fill={i === ultimo ? COR.contas : COR.contasSoft} />
                ))}
              </Bar>
              <Bar dataKey="cartao" stackId="t" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {v.serie.map((p, i) => (
                  <Cell key={p.idx} fill={i === ultimo ? COR.cartao : COR.cartaoSoft} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
      {v && v.serie.every((p) => p.total === 0) && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Sem gastos no período.
        </Typography>
      )}
    </SectionCard>
  );
}
