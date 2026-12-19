import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { TrendPill } from '../../components/ui/StatusPill';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import { palette } from '../../styles/tokens';
import { MONTHS_PT } from '../../utils/format';
import { kwh } from './formatos';
import { barrasDoAno, variacaoNoAno } from './painel/numerosDoPainel';
import type { DadosDoPainel } from './useDashboardData';

function LegendaDoAno({ cor, ano }: Readonly<{ cor: string; ano: number }>) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}>
      <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: cor }} />
      {ano}
    </Stack>
  );
}

export function GeracaoNoAno({ d, celular }: Readonly<{ d: DadosDoPainel; celular: boolean }>) {
  const { hoje, solarAno, solarMes } = d;
  const variacao = variacaoNoAno(solarAno);
  return (
    <SectionCard
      title="Geração no ano"
      subtitle={
        solarAno?.melhorMes
          ? `kWh por mês · melhor mês: ${MONTHS_PT[solarAno.melhorMes.idx]} (${kwh(solarAno.melhorMes.valor, 0)})`
          : 'kWh por mês'
      }
      action={
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <LegendaDoAno cor={palette.gray[300]} ano={hoje.ano - 1} />
          <LegendaDoAno cor={colors.chart.primary} ano={hoje.ano} />
          {variacao !== null && <TrendPill value={variacao} positiveIsGood />}
        </Stack>
      }
    >
      {d.anoStatus === 'loading' ? (
        <Skeleton variant="rounded" height={230} />
      ) : !solarAno ? (
        <EmptyState message="Não foi possível carregar a geração do ano." />
      ) : (
        <>
          <Box sx={{ height: { xs: 200, md: 220 } }}>
            <ResponsiveContainer width="100%" height="100%" debounce={50}>
              <BarChart
                data={barrasDoAno(solarAno, hoje.mes)}
                margin={{ top: 8, right: 4, left: -8, bottom: 0 }}
                barGap={2}
              >
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="mes" {...axisProps} interval={celular ? 1 : 0} fontSize={11} />
                <YAxis {...yAxisProps} width={40} />
                <RTooltip
                  {...tooltipProps}
                  formatter={(v, n) => [kwh(Number(v), 0), n === 'atual' ? String(hoje.ano) : String(hoje.ano - 1)]}
                />
                <Bar dataKey="anterior" fill={palette.gray[300]} radius={[3, 3, 0, 0]} />
                <Bar dataKey="atual" fill={colors.chart.primary} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
          {solarMes?.previsao ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              Previsão de {MONTHS_PT[hoje.mes - 1]}: <b>~{kwh(Math.round(solarMes.previsao), 0)}</b>
            </Typography>
          ) : null}
        </>
      )}
    </SectionCard>
  );
}
