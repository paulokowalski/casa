import { Box, Stack, Typography } from '@mui/material';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { axisProps, axisTick, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { type Linha, type Medida, type ResumoDoConsumo, textoDoValor } from './periodos';
import { tituloDaListaDoConsumo, totalDaBarra, valorDoEixoDoConsumo } from './rotulos';

const BARRAS_COM_TOTAL_NO_CELULAR = 12;
const BARRAS_COM_TOTAL_NO_COMPUTADOR = 31;

const mostrarAte = (maximo: number, barras: Linha[]) => (barras.length > maximo ? 'none' : 'inline');

interface ListaPorAparelhoProps {
  partes: ResumoDoConsumo['partes'];
  medida: Medida;
  tarifa: number;
  cor: (aparelho: string) => string;
}

function ListaPorAparelho({ partes, medida, tarifa, cor }: Readonly<ListaPorAparelhoProps>) {
  return (
    <Stack spacing={1.5} sx={{ flex: '1 1 220px' }} aria-label="Consumo por aparelho" role="list">
      <Typography variant="caption" color="text.secondary">
        {tituloDaListaDoConsumo(medida)}
      </Typography>
      {partes.map((p) => (
        <Box key={p.aparelho} role="listitem" aria-label={p.nome}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {p.nome}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {textoDoValor(p.valor, medida, tarifa)} · {p.percentual}%
            </Typography>
          </Stack>
          <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}>
            <Box sx={{ height: '100%', width: `${p.percentual}%`, bgcolor: cor(p.aparelho) }} />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

interface GraficoDoConsumoProps extends ListaPorAparelhoProps {
  titulo: string;
  barras: Linha[];
  eixo: 'dia' | 'hora';
  visiveis: [string, string][];
}

export function GraficoDoConsumo({
  titulo,
  barras,
  eixo,
  visiveis,
  partes,
  medida,
  tarifa,
  cor,
}: Readonly<GraficoDoConsumoProps>) {
  const variosAres = visiveis.length > 1;
  return (
    <SectionCard>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        <Box sx={{ flex: '999 1 480px', minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            {titulo}
          </Typography>
          <Box
            role="group"
            aria-label="Gráfico do consumo"
            sx={{
              height: { xs: 240, md: 280 },
              '& .recharts-label-list': {
                display: {
                  xs: mostrarAte(BARRAS_COM_TOTAL_NO_CELULAR, barras),
                  md: mostrarAte(BARRAS_COM_TOTAL_NO_COMPUTADOR, barras),
                },
              },
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={barras} margin={{ top: 20, right: 8, left: -4, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey={eixo} {...axisProps} minTickGap={16} />
                <YAxis
                  {...yAxisProps}
                  width={48}
                  domain={[0, 'auto']}
                  tickFormatter={(v: number) => valorDoEixoDoConsumo(medida, v)}
                />
                <Tooltip {...tooltipProps} formatter={(v, nome) => [textoDoValor(Number(v), medida, tarifa), nome]} />
                {variosAres && <Legend wrapperStyle={{ fontSize: 12 }} />}
                {visiveis.map(([id, nome]) => (
                  <Bar key={id} dataKey={id} name={nome} stackId="h" fill={cor(id)} isAnimationActive={false} />
                ))}
                <Line
                  dataKey="total"
                  name="Total"
                  strokeWidth={0}
                  dot={false}
                  activeDot={false}
                  legendType="none"
                  tooltipType={variosAres ? undefined : 'none'}
                  isAnimationActive={false}
                >
                  <LabelList position="top" {...axisTick} formatter={totalDaBarra} />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </Box>
        </Box>
        {variosAres && <ListaPorAparelho partes={partes} medida={medida} tarifa={tarifa} cor={cor} />}
      </Box>
    </SectionCard>
  );
}
