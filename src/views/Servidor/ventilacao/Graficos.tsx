import { Box, Skeleton, Typography, Stack } from '@mui/material';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../../components/charts/chartTheme';
import { colors } from '../../../styles/colors';
import type { VentilacaoDia, VentilacaoResumoDia } from '../../../types/servidor';
import { formatDateBR } from '../../../utils/format';
import { diasAtras, graus, minutosLegivel } from '../formatos';
import { DIAS_NO_GRAFICO, hora, grausEixo, horasEixo } from './apoio';

export function GraficoDia({ dia, carregando }: Readonly<{ dia: VentilacaoDia | null; carregando: boolean }>) {
  const r = dia?.resumo;
  const subtitulo = r
    ? `Ligadas ${minutosLegivel(r.minutosLigada)} · ligou ${r.vezesLigou} ${r.vezesLigou === 1 ? 'vez' : 'vezes'} · ${minutosLegivel(r.minutosComDados)} com leitura`
    : undefined;
  return (
    <SectionCard title="Ventoinhas e temperaturas" subtitle={subtitulo}>
      {carregando && !dia ? (
        <Skeleton variant="rounded" height={260} />
      ) : !dia || dia.pontos.length === 0 ? (
        <EmptyState message="Sem leituras neste dia (o histórico começou em 21/11/2026 à noite)." />
      ) : (
        <>
          <Box sx={{ height: { xs: 240, md: 300 } }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dia.pontos} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
                <YAxis yAxisId="t" {...yAxisProps} width={44} domain={['auto', 'auto']} tickFormatter={grausEixo} />
                <YAxis yAxisId="f" hide domain={[0, 1]} />
                <Tooltip
                  {...tooltipProps}
                  cursor={{ stroke: colors.chart.muted }}
                  formatter={(v, nome) => {
                    if (nome === 'Ventoinhas') return [v === 1 ? 'ligadas' : v === 0 ? 'desligadas' : '—', nome];
                    return [v === null || v === undefined ? '—' : graus(Number(v)), nome];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  yAxisId="f"
                  type="stepAfter"
                  dataKey="ligada"
                  name="Ventoinhas"
                  stroke={colors.chart.primary}
                  strokeWidth={0}
                  fill={colors.chart.primarySoft}
                  fillOpacity={0.6}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="t"
                  type="monotone"
                  dataKey="hds"
                  name="HDs"
                  stroke={colors.chart.warning}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="t"
                  type="monotone"
                  dataKey="nvme"
                  name="NVMe"
                  stroke={colors.chart.violet}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="t"
                  type="monotone"
                  dataKey="soc"
                  name="SoC"
                  stroke={colors.chart.secondary}
                  strokeWidth={1.5}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </Box>
          <Periodos periodos={dia.periodos} />
        </>
      )}
    </SectionCard>
  );
}

function Periodos({ periodos }: Readonly<{ periodos: VentilacaoDia['periodos'] }>) {
  if (periodos.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        As ventoinhas não ligaram neste dia.
      </Typography>
    );
  }
  return (
    <Stack direction="row" spacing={0.75} sx={{ mt: 1.5, flexWrap: 'wrap' }} aria-label="Períodos ligadas">
      {periodos.map((p) => (
        <StatusPill key={p.inicio} size="sm" tone="info">
          {hora(p.inicio)}–{hora(p.fim)} · {minutosLegivel(p.minutos)}
        </StatusPill>
      ))}
    </Stack>
  );
}

export function GraficoDias({
  dias,
  carregando,
  selecionado,
  onSelecionar,
}: Readonly<{
  dias: VentilacaoResumoDia[];
  carregando: boolean;
  selecionado: string;
  onSelecionar: (data: string) => void;
}>) {
  const porData = new Map(dias.map((d) => [d.data, d]));
  const pontos = Array.from({ length: DIAS_NO_GRAFICO }, (_v, i) => {
    const data = diasAtras(DIAS_NO_GRAFICO - 1 - i);
    const d = porData.get(data);
    return {
      data,
      rotulo: `${data.slice(8, 10)}/${data.slice(5, 7)}`,
      horas: d ? Math.round((d.minutosLigada / 60) * 10) / 10 : null,
      minutos: d?.minutosLigada ?? null,
      comDados: d?.minutosComDados ?? 0,
      vezes: d?.vezesLigou ?? 0,
    };
  });
  const temDados = dias.length > 0;
  return (
    <SectionCard
      title="Tempo ligadas por dia"
      subtitle={`Últimos ${DIAS_NO_GRAFICO} dias · toque em um dia para ver o gráfico dele`}
    >
      {carregando && !temDados ? (
        <Skeleton variant="rounded" height={240} />
      ) : !temDados ? (
        <EmptyState message="Ainda não há dias com leitura." />
      ) : (
        <Box sx={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pontos} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="rotulo" {...axisProps} minTickGap={8} />
              <YAxis {...yAxisProps} width={40} tickFormatter={horasEixo} allowDecimals={false} />
              <Tooltip
                {...tooltipProps}
                labelFormatter={(_r, p) => (p?.[0]?.payload ? formatDateBR(p[0].payload.data) : '')}
                formatter={(_v, _n, item) => {
                  const p = item.payload as (typeof pontos)[number];
                  if (p.minutos === null) return ['sem leitura', 'Ventoinhas'];
                  return [
                    `${minutosLegivel(p.minutos)} (ligou ${p.vezes}×, ${minutosLegivel(p.comDados)} com leitura)`,
                    'Ligadas',
                  ];
                }}
              />
              <Bar
                dataKey="horas"
                radius={[3, 3, 0, 0]}
                onClick={(d) => d?.payload?.data && onSelecionar(d.payload.data)}
                style={{ cursor: 'pointer' }}
              >
                {pontos.map((p) => (
                  <Cell key={p.data} fill={p.data === selecionado ? colors.chart.primary : colors.chart.primarySoft} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}
