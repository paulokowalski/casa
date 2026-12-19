import { Box, Skeleton } from '@mui/material';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { TrendPill } from '../../components/ui/StatusPill';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import type { FipeHistorico, Status } from './useDashboardData';

function Depreciacao({ perdaMensalMedia, projecao12m }: Readonly<{ perdaMensalMedia: number; projecao12m: number }>) {
  return (
    <Box
      sx={{
        mt: 1.5,
        bgcolor: 'grey.50',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        p: 1.5,
        fontSize: '0.8125rem',
      }}
    >
      {perdaMensalMedia > 0 ? (
        <>
          Depreciação média de <b>{formatCurrency(perdaMensalMedia, true)}/mês</b> · projeção em 12 meses:{' '}
          <b>{formatCurrency(projecao12m, true)}</b>
        </>
      ) : (
        <>
          O valor se manteve ou subiu no período — média de <b>+{formatCurrency(-perdaMensalMedia, true)}/mês</b>.
        </>
      )}
    </Box>
  );
}

export function ValorDoCarro({
  fipe,
  status,
  celular,
}: Readonly<{ fipe: FipeHistorico | null; status: Status; celular: boolean }>) {
  return (
    <SectionCard
      title="Valor do carro (FIPE)"
      subtitle={fipe?.descricao ? `${fipe.descricao} · últimos 12 meses` : 'Últimos 12 meses'}
      action={
        fipe?.variacao12m != null ? <TrendPill value={fipe.variacao12m} positiveIsGood suffix="em 12m" /> : undefined
      }
    >
      {status === 'loading' ? (
        <Skeleton variant="rounded" height={230} />
      ) : !fipe || fipe.pontos.length < 2 ? (
        <EmptyState
          message={status === 'erro' ? 'Não foi possível carregar o histórico FIPE.' : 'Histórico FIPE insuficiente.'}
        />
      ) : (
        <>
          <Box sx={{ height: { xs: 180, md: 200 } }}>
            <ResponsiveContainer width="100%" height="100%" debounce={50}>
              <LineChart data={fipe.pontos} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="rotulo" {...axisProps} minTickGap={celular ? 30 : 16} />
                <YAxis
                  {...yAxisProps}
                  width={48}
                  domain={['auto', 'auto']}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <RTooltip
                  {...tooltipProps}
                  formatter={(v) => [formatCurrency(Number(v)), 'FIPE']}
                  labelFormatter={(l) => `Referência ${l}`}
                />
                <Line
                  type="monotone"
                  dataKey="valor"
                  stroke={palette.violet[600]}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>
          {fipe.perdaMensalMedia !== null && fipe.projecao12m !== null && (
            <Depreciacao perdaMensalMedia={fipe.perdaMensalMedia} projecao12m={fipe.projecao12m} />
          )}
        </>
      )}
    </SectionCard>
  );
}
