import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Alert, Box, IconButton, Skeleton, Stack, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import { arCondicionadoService } from '../../services/arCondicionado';
import { isoLocal, minutosLegivel } from '../Servidor/formatos';
import { ATUALIZAR_AGORA_MS, diaDoAr, diaVizinho, watts } from './apoio';
import { textoDoValor } from './periodos';
import { custoDoDia, grauDoEixo, grauOuTraco, kwhLegivel, legendaDasFaixas, quandoDoDia, tituloDoDia } from './rotulos';
import { useLeitura } from './useLeitura';

const MARGEM = { top: 8, right: 8, left: -4, bottom: 0 };

function Numero({ rotulo, valor, detalhe }: Readonly<{ rotulo: string; valor: string; detalhe?: string }>) {
  return (
    <SectionCard>
      <Box role="group" aria-label={`${rotulo}: ${valor}`}>
        <Typography variant="caption">{rotulo}</Typography>
        <Typography variant="h4">{valor}</Typography>
        {detalhe && (
          <Typography variant="body2" color="text.secondary">
            {detalhe}
          </Typography>
        )}
      </Box>
    </SectionCard>
  );
}

function Grafico({
  titulo,
  subtitulo,
  children,
}: Readonly<{ titulo: string; subtitulo: string; children: ReactNode }>) {
  return (
    <SectionCard title={titulo} subtitle={subtitulo}>
      <Box sx={{ height: { xs: 220, md: 260 } }} role="img" aria-label={titulo}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}

const faixasVermelhas = (faixas: { de: string; ate: string }[]) =>
  faixas.map((f) => <ReferenceArea key={f.de} x1={f.de} x2={f.ate} fill={colors.chart.error} fillOpacity={0.12} />);

export function DiaDoAr({ aparelho, cor, tarifa }: Readonly<{ aparelho: string; cor: string; tarifa: number }>) {
  const hoje = isoLocal(new Date());
  const [data, setData] = useState(hoje);
  const lerDia = useCallback(() => arCondicionadoService.dia(data), [data]);
  const dia = useLeitura(lerDia, ATUALIZAR_AGORA_MS);
  const d = useMemo(() => dia.valor && diaDoAr(dia.valor, aparelho), [dia.valor, aparelho]);
  const quando = quandoDoDia(data, hoje);
  const legendaFaixas = d ? legendaDasFaixas(d.faixas) : '';
  return (
    <Stack spacing={2} role="group" aria-label={`Dia do ar ${quando}`}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
          {tituloDoDia(data, hoje)}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          <IconButton aria-label="Dia anterior" onClick={() => setData(diaVizinho(data, -1))}>
            <ChevronLeftIcon />
          </IconButton>
          <IconButton aria-label="Próximo dia" disabled={data >= hoje} onClick={() => setData(diaVizinho(data, 1))}>
            <ChevronRightIcon />
          </IconButton>
        </Stack>
      </Stack>
      {dia.erro && <Alert severity="warning">{dia.erro}</Alert>}
      {dia.valor === null && !dia.erro && <Skeleton variant="rounded" height={240} />}
      {dia.valor && !d && <EmptyState compact message={`Sem leituras deste ar ${quando}.`} />}
      {d && (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
              gap: 2,
            }}
          >
            <Numero rotulo="Consumo" valor={kwhLegivel(d.resumo.kwh)} detalhe={custoDoDia(d.resumo.kwh, tarifa)} />
            <Numero rotulo="Pico de potência" valor={watts(d.pico)} />
            <Numero rotulo="Potência média ligado" valor={watts(d.mediaLigado)} />
            <Numero
              rotulo="Ligado"
              valor={minutosLegivel(d.resumo.minutosLigado)}
              detalhe={`no máximo ${minutosLegivel(d.resumo.minutosNoMaximo)}`}
            />
          </Box>

          {d.pico !== null && (
            <Grafico titulo="Potência" subtitulo={`Watts a cada minuto${legendaFaixas}`}>
              <AreaChart data={d.pontos} margin={MARGEM}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
                <YAxis {...yAxisProps} width={64} tickFormatter={(v: number) => watts(v)} />
                {faixasVermelhas(d.faixas)}
                <Tooltip {...tooltipProps} formatter={(v) => [watts(v == null ? null : Number(v)), 'Potência']} />
                <Area
                  type="stepAfter"
                  dataKey="potencia"
                  stroke={cor}
                  strokeWidth={2}
                  fill={cor}
                  fillOpacity={0.15}
                  isAnimationActive={false}
                />
              </AreaChart>
            </Grafico>
          )}

          {d.porHora.length > 0 && (
            <Grafico titulo="Consumo por hora" subtitulo="kWh em cada hora do dia">
              <BarChart data={d.porHora} margin={MARGEM}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="hora" {...axisProps} interval={2} />
                <YAxis {...yAxisProps} width={44} />
                <Tooltip
                  {...tooltipProps}
                  formatter={(v) => [v == null ? 'sem medição' : textoDoValor(Number(v), 'kwh', tarifa), 'Consumo']}
                />
                <Bar dataKey="kwh" fill={cor} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </Grafico>
          )}

          <Grafico titulo="Temperatura ajustada × ambiente" subtitulo={`Graus a cada minuto${legendaFaixas}`}>
            <LineChart data={d.pontos} margin={MARGEM}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
              <YAxis {...yAxisProps} width={52} domain={['auto', 'auto']} tickFormatter={grauDoEixo} />
              {faixasVermelhas(d.faixas)}
              <Tooltip {...tooltipProps} formatter={(v, nome) => [grauOuTraco(v == null ? null : Number(v)), nome]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="ambiente"
                name="Ambiente"
                stroke={colors.chart.primary}
                strokeWidth={2}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                type="stepAfter"
                dataKey="ajustado"
                name="Ajustado"
                stroke={colors.chart.secondary}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </Grafico>
        </>
      )}
    </Stack>
  );
}
