import { Box } from '@mui/material';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { SectionCard } from '../../components/ui/SectionCard';
import { colors } from '../../styles/colors';

interface Serie {
  chave: string;
  nome: string;
  cor: string;
  tracejada?: boolean;
}

interface GraficoProps {
  titulo: string;
  subtitulo?: string;
  pontos: object[];
  series: Serie[];
  formatar: (v: number) => string;
  formatarEixo?: (v: number) => string;
  dominio?: [number | 'auto', number | 'auto'];
  limite?: number;
  altura?: { xs: number; md: number };
  comPontos?: boolean;
}

export function Grafico({
  titulo,
  subtitulo,
  pontos,
  series,
  formatar,
  formatarEixo,
  dominio,
  limite,
  altura = { xs: 200, md: 240 },
  comPontos = false,
}: Readonly<GraficoProps>) {
  return (
    <SectionCard title={titulo} subtitle={subtitulo}>
      <Box sx={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={pontos} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
            <YAxis {...yAxisProps} width={56} domain={dominio} tickFormatter={formatarEixo ?? formatar} />
            <Tooltip
              {...tooltipProps}
              cursor={{ stroke: colors.chart.muted }}
              formatter={(v, nome) => [v === null || v === undefined ? '—' : formatar(Number(v)), nome]}
            />
            {series.length > 1 && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />}
            {limite !== undefined && (
              <ReferenceLine y={limite} stroke={colors.chart.warning} strokeDasharray="4 4" ifOverflow="extendDomain" />
            )}
            {series.map((s) => (
              <Line
                key={s.chave}
                type="monotone"
                dataKey={s.chave}
                name={s.nome}
                stroke={s.cor}
                strokeWidth={s.tracejada ? 1.5 : 2}
                strokeDasharray={s.tracejada ? '4 3' : undefined}
                dot={comPontos ? { r: 2.5 } : false}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}
