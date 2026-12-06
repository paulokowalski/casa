import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Box } from '@mui/material';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../charts/chartTheme';
import { EmptyState } from '../ui/EmptyState';
import { colors } from '../../styles/colors';
import { formatCurrency } from '../../utils/format';

/** Um momento do gráfico: `t` em milissegundos e o preço de cada linha pela chave dela. */
export type PontoDoGrafico = { t: number } & Record<string, number | string | null | undefined>;

export interface LinhaDoGrafico {
  chave: string;
  rotulo: string;
}

interface GraficoDePrecosProps {
  dados: PontoDoGrafico[];
  linhas: LinhaDoGrafico[];
  alvo: number | null;
  /** A API mandou o menor preço de cada dia (períodos longos), não cada busca. */
  porDia: boolean;
  formatar: (v: number) => string;
  /** Nome da linha na dica; por padrão, o rótulo dela. */
  nomeNaDica?: (linha: LinhaDoGrafico, ponto: PontoDoGrafico | undefined) => string;
  larguraEixo?: number;
}

const diaMes = (t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

/** Histórico de preços de um robô: uma linha em degraus por série, com a linha tracejada do preço-alvo. */
export function GraficoDePrecos({
  dados,
  linhas,
  alvo,
  porDia,
  formatar,
  nomeNaDica = (l) => l.rotulo,
  larguraEixo = 64,
}: Readonly<GraficoDePrecosProps>) {
  if (dados.length === 0) return <EmptyState message="Nenhuma busca neste período." compact />;
  const legenda = linhas.length > 1;
  const linhaDe = (chave: unknown) => linhas.find((l) => l.chave === chave);

  return (
    <Box sx={{ height: legenda ? { xs: 240, md: 300 } : { xs: 220, md: 260 } }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            {...axisProps}
            minTickGap={36}
            tickFormatter={diaMes}
          />
          <YAxis
            {...yAxisProps}
            width={larguraEixo}
            domain={['auto', 'auto']}
            tickFormatter={(v: number) => formatCurrency(v, true)}
          />
          <ChartTooltip
            {...tooltipProps}
            cursor={{ stroke: colors.chart.axis }}
            labelFormatter={(t) =>
              porDia
                ? `Menor preço de ${new Date(Number(t)).toLocaleDateString('pt-BR')}`
                : new Date(Number(t)).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
            }
            formatter={(v, chave, item) => {
              const linha = linhaDe(chave);
              return [
                formatar(Number(v)),
                linha ? nomeNaDica(linha, item?.payload as PontoDoGrafico | undefined) : String(chave),
              ];
            }}
          />
          {legenda && (
            <Legend formatter={(chave: string) => linhaDe(chave)?.rotulo ?? chave} wrapperStyle={{ fontSize: 12 }} />
          )}
          {alvo && (
            <ReferenceLine
              y={alvo}
              stroke={colors.chart.success}
              strokeDasharray="6 4"
              label={{
                value: `alvo ${formatar(alvo)}`,
                position: 'insideTopRight',
                fill: colors.chart.success,
                fontSize: 12,
              }}
            />
          )}
          {linhas.map((l, i) => (
            <Line
              key={l.chave}
              dataKey={l.chave}
              type="stepAfter"
              stroke={colors.chart.series[i % colors.chart.series.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}
