import { useCallback, useMemo } from 'react';
import { Alert, Skeleton, Typography } from '@mui/material';
import { Area, AreaChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArDia } from '../../types/arCondicionado';
import { ATUALIZAR_HISTORICO_MS, diaDoAr, watts } from './apoio';
import { FaixasNoMaximo } from './FaixasNoMaximo';
import { datasDoPeriodo, type Periodo } from './filtroDePeriodo';
import { GraficoComTitulo } from './GraficoComTitulo';
import type { Linha } from './periodos';
import {
  cabeNaPotencia,
  MAXIMO_DE_DIAS_NA_POTENCIA,
  potenciaPorHora,
  potenciaPorMinuto,
  temPotencia,
} from './potencia';
import { legendaDasFaixas } from './rotulos';
import { useLeitura } from './useLeitura';

interface SeriesProps {
  aparelho: string;
  visiveis: [string, string][];
  cor: (aparelho: string) => string;
}

interface GraficoDePotenciaProps extends Omit<SeriesProps, 'aparelho'> {
  linhas: Linha[];
  subtitulo: string;
  faixas?: { de: string; ate: string }[];
}

function GraficoDePotencia({ linhas, subtitulo, faixas = [], visiveis, cor }: Readonly<GraficoDePotenciaProps>) {
  if (!temPotencia(linhas)) return null;
  const variosAres = visiveis.length > 1;
  return (
    <GraficoComTitulo titulo="Potência" subtitulo={subtitulo + legendaDasFaixas(faixas)}>
      <AreaChart data={linhas} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="quando" {...axisProps} minTickGap={32} />
        <YAxis {...yAxisProps} width={64} tickFormatter={(v: number) => watts(v)} />
        <FaixasNoMaximo faixas={faixas} />
        <Tooltip {...tooltipProps} formatter={(v, nome) => [watts(v == null ? null : Number(v)), nome]} />
        {variosAres && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {visiveis.map(([id, nome]) => (
          <Area
            key={id}
            type="stepAfter"
            dataKey={id}
            name={nome}
            stroke={cor(id)}
            strokeWidth={2}
            fill={cor(id)}
            fillOpacity={variosAres ? 0 : 0.15}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </GraficoComTitulo>
  );
}

export function PotenciaDoDia({ dia, aparelho, ...series }: Readonly<SeriesProps & { dia: ArDia }>) {
  const linhas = useMemo(() => potenciaPorMinuto(dia, aparelho), [dia, aparelho]);
  const faixas = useMemo(() => diaDoAr(dia, aparelho)?.faixas, [dia, aparelho]);
  return <GraficoDePotencia linhas={linhas} subtitulo="Watts a cada minuto" faixas={faixas} {...series} />;
}

function PotenciaDosDias({ periodo, aparelho, ...series }: Readonly<SeriesProps & { periodo: Periodo }>) {
  const { de, ate } = periodo;
  const ler = useCallback(() => Promise.all(datasDoPeriodo({ de, ate }).map(arCondicionadoService.dia)), [de, ate]);
  const { valor: dias, erro } = useLeitura(ler, ATUALIZAR_HISTORICO_MS);
  const linhas = useMemo(() => dias && potenciaPorHora(dias, aparelho), [dias, aparelho]);
  return (
    <>
      {erro && <Alert severity="warning">Potência: {erro}</Alert>}
      {!linhas && !erro && <Skeleton variant="rounded" height={260} />}
      {linhas && <GraficoDePotencia linhas={linhas} subtitulo="Watts, média de cada hora" {...series} />}
    </>
  );
}

export function PotenciaDoPeriodo(props: Readonly<SeriesProps & { periodo: Periodo }>) {
  if (cabeNaPotencia(props.periodo)) return <PotenciaDosDias {...props} />;
  return (
    <Typography variant="body2" color="text.secondary">
      Escolha até {MAXIMO_DE_DIAS_NA_POTENCIA} dias para ver o gráfico de potência.
    </Typography>
  );
}
