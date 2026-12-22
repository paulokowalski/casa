import { useMemo } from 'react';
import { Box, Stack } from '@mui/material';
import { CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import type { ArDia } from '../../types/arCondicionado';
import { minutosLegivel } from '../Servidor/formatos';
import { diaDoAr, watts } from './apoio';
import { grauDoEixo, grauOuTraco, legendaDasFaixas } from './rotulos';
import { FaixasNoMaximo } from './FaixasNoMaximo';
import { GraficoComTitulo } from './GraficoComTitulo';
import { Numero } from './Numero';

const MARGEM = { top: 8, right: 8, left: -4, bottom: 0 };

interface DiaDoArProps {
  dia: ArDia;
  aparelho: string;
}

export function DiaDoAr({ dia, aparelho }: Readonly<DiaDoArProps>) {
  const d = useMemo(() => diaDoAr(dia, aparelho), [dia, aparelho]);
  if (!d) return null;
  const legendaFaixas = legendaDasFaixas(d.faixas);
  return (
    <Stack spacing={2} role="group" aria-label="Detalhes do dia">
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        <Numero rotulo="Pico de potência" valor={watts(d.pico)} />
        <Numero rotulo="Potência média ligado" valor={watts(d.mediaLigado)} />
        <Numero
          rotulo="Ligado"
          valor={minutosLegivel(d.resumo.minutosLigado)}
          detalhe={`no máximo ${minutosLegivel(d.resumo.minutosNoMaximo)}`}
        />
      </Box>

      <GraficoComTitulo titulo="Temperatura ajustada × ambiente" subtitulo={`Graus a cada minuto${legendaFaixas}`}>
        <LineChart data={d.pontos} margin={MARGEM}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
          <YAxis {...yAxisProps} width={52} domain={['auto', 'auto']} tickFormatter={grauDoEixo} />
          <FaixasNoMaximo faixas={d.faixas} />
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
      </GraficoComTitulo>
    </Stack>
  );
}
