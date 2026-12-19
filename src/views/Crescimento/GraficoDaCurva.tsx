import { Box } from '@mui/material';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cor } from './estilo';
import { dataCurta, percentil } from './formato';
import { estiloDica } from '../../styles/tokens';
import { ehLinhaDaCurva, rotuloDaIdade, type LinhaDaCurva } from './linhasDaCurva';

export function GraficoDaCurva({
  linhas,
  unidade,
  forte,
}: Readonly<{ linhas: LinhaDaCurva[]; unidade: string; forte: string }>) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={linhas} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
        <CartesianGrid stroke={cor.borda} />
        <XAxis
          dataKey="meses"
          type="number"
          domain={[0, 'dataMax']}
          tickFormatter={rotuloDaIdade}
          tick={{ fontSize: 11, fill: cor.tintaSuave }}
          allowDecimals={false}
        />
        <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: cor.tintaSuave }} width={48} />
        <Area
          dataKey="faixa"
          stroke="none"
          fill={cor.menta}
          fillOpacity={0.25}
          isAnimationActive={false}
          connectNulls
          activeDot={false}
        />
        <Line
          dataKey="p3"
          stroke={cor.amarelo}
          strokeDasharray="4 4"
          dot={false}
          isAnimationActive={false}
          connectNulls
          activeDot={false}
        />
        <Line
          dataKey="p97"
          stroke={cor.amarelo}
          strokeDasharray="4 4"
          dot={false}
          isAnimationActive={false}
          connectNulls
          activeDot={false}
        />
        <Line
          dataKey="p50"
          stroke={cor.mentaForte}
          strokeOpacity={0.6}
          dot={false}
          isAnimationActive={false}
          connectNulls
          activeDot={false}
        />
        <Line
          dataKey="crianca"
          stroke={forte}
          strokeWidth={2.5}
          dot={{ r: 4, fill: forte }}
          connectNulls
          isAnimationActive={false}
        />
        <Tooltip
          content={({ active, payload }) => {
            const l: unknown = payload?.[0]?.payload;
            if (!active || !ehLinhaDaCurva(l)) return null;
            return (
              <Box sx={{ ...estiloDica, px: 1.25, py: 1 }}>
                {l.crianca != null ? (
                  <>
                    <strong>
                      {l.crianca.toLocaleString('pt-BR')} {unidade}
                    </strong>{' '}
                    {percentil(l.percentil)}
                    <br />
                    {dataCurta(l.data)}
                  </>
                ) : (
                  <>
                    {rotuloDaIdade(l.meses)}: mediana {l.p50?.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}{' '}
                    {unidade}
                  </>
                )}
              </Box>
            );
          }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
