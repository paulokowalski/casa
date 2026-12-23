import { Box, Skeleton, Typography, useMediaQuery, useTheme, Stack } from '@mui/material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LabelProps, TooltipContentProps } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { BarrasPorMes } from '../../components/charts/BarrasPorMes';
import { compactNumber, axisProps, gridProps, yAxisProps } from '../../components/charts/chartTheme';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { barraDoTopo, type Futuro as Dados, type PontoFuturo } from '../../lib/financas/futuro';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import { chartPalette, palette, tones } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { LegendaGrafico } from '../../components/charts/LegendaGrafico';
import { CaixaDica, LinhaDica } from '../../components/charts/DicaGrafico';

const COR = {
  contas: palette.brand[600],
  parcelas: chartPalette[1],
  renda: palette.success[600],
};

const sinal = (v: number) => `${v < 0 ? '−' : '+'}${compactNumber(Math.abs(v))}`;
const corSobra = (v: number) => (v >= 0 ? tones.success.fg : tones.error.fg);

function Dica({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const p: PontoFuturo = payload[0].payload;
  return (
    <CaixaDica titulo={rotuloMesLongo(p.idx)} larguraMinima={220}>
      <LinhaDica rotulo="Contas fixas" valor={formatCurrency(p.contas)} />
      <LinhaDica rotulo="Parcelas do cartão" valor={formatCurrency(p.parcelas)} />
      <Box sx={{ borderTop: 1, borderColor: 'divider', mt: 0.75, pt: 0.25 }}>
        <LinhaDica rotulo="Custo total previsto" valor={formatCurrency(p.total)} cor="text.primary" />
        {p.sobra !== null && (
          <LinhaDica
            rotulo={p.sobra >= 0 ? 'Sobra da renda' : 'Falta na renda'}
            valor={formatCurrency(Math.abs(p.sobra))}
            cor={corSobra(p.sobra)}
          />
        )}
      </Box>
    </CaixaDica>
  );
}

const rotuloTopo = (pontos: PontoFuturo[], barra: 'contas' | 'parcelas') => (p: LabelProps) => {
  const ponto = p.index === undefined ? undefined : pontos[p.index];
  if (!ponto || ponto.total <= 0 || barraDoTopo(ponto) !== barra) return null;
  const x = Number(p.x) + Number(p.width) / 2;
  const y = Number(p.y);
  return (
    <g>
      {ponto.sobra !== null && (
        <text x={x} y={y - 21} textAnchor="middle" fontSize={11} fontWeight={600} fill={corSobra(ponto.sobra)}>
          {sinal(ponto.sobra)}
        </text>
      )}
      <text x={x} y={y - 6} textAnchor="middle" fontSize={11} fontWeight={600} fill={palette.gray[700]}>
        {compactNumber(ponto.total)}
      </text>
    </g>
  );
};

function BarrasCelular({ d }: Readonly<{ d: Dados }>) {
  return (
    <BarrasPorMes
      escala={Math.max(d.renda ?? 0, ...d.pontos.map((p) => p.total))}
      linhas={d.pontos.map((p) => ({
        chave: p.idx,
        rotulo: p.rotulo,
        segmentos: [
          { valor: p.contas, cor: COR.contas },
          { valor: p.parcelas, cor: COR.parcelas },
        ],
        valor: (
          <>
            <Typography variant="caption" color="text.primary" sx={{ fontWeight: 600, display: 'block' }}>
              {compactNumber(p.total)}
            </Typography>
            {p.sobra !== null && (
              <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', color: corSobra(p.sobra) }}>
                {sinal(p.sobra)}
              </Typography>
            )}
          </>
        ),
      }))}
    />
  );
}

export function Futuro() {
  const { futuro: d, futuroIndisponivel } = useGestaoFinanceira();
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));

  const primeiro = d?.pontos[0];
  const ultimo = d?.pontos.at(-1);
  const periodo =
    primeiro && ultimo
      ? `${rotuloMesLongo(primeiro.idx).toLowerCase()} a ${rotuloMesLongo(ultimo.idx).toLowerCase()}`
      : '';

  return (
    <SectionCard
      aria-label="Custo e sobra previstos"
      title="Custo e sobra previstos nos próximos 12 meses"
      subtitle={
        periodo
          ? `De ${periodo}, só com valores já lançados: contas cadastradas e parcelas do cartão`
          : 'Só com valores já lançados: contas cadastradas e parcelas do cartão'
      }
    >
      {!d && futuroIndisponivel ? (
        <Typography color="text.secondary">
          Não foi possível carregar a previsão agora. Ela volta quando você atualizar a tela.
        </Typography>
      ) : !d ? (
        <Skeleton variant="rounded" height={340} />
      ) : (
        <>
          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
            <LegendaGrafico cor={COR.contas} texto="Contas fixas" />
            <LegendaGrafico cor={COR.parcelas} texto="Parcelas do cartão" />
            {d.renda && <LegendaGrafico cor={COR.renda} texto="Renda líquida" tracejado />}
            {d.renda && (
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}
              >
                <Box component="b" sx={{ color: tones.success.fg }}>
                  +
                </Box>
                Sobra no mês
              </Stack>
            )}
          </Stack>

          {celular ? (
            <BarrasCelular d={d} />
          ) : (
            <Box sx={{ height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.pontos} margin={{ top: 36, right: 4, left: -8, bottom: 0 }} barCategoryGap="22%">
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="rotulo" {...axisProps} interval="preserveStartEnd" minTickGap={4} fontSize={11} />
                  <YAxis
                    {...yAxisProps}
                    width={48}
                    tickFormatter={compactNumber}
                    domain={[0, (max: number) => Math.max(max, d.renda ?? 0) * 1.08]}
                  />
                  <Tooltip cursor={{ fill: palette.gray[100] }} content={Dica} />
                  {d.renda && (
                    <ReferenceLine
                      zIndex={250}
                      y={d.renda}
                      stroke={COR.renda}
                      strokeDasharray="6 4"
                      strokeWidth={1.5}
                    />
                  )}
                  <Bar dataKey="contas" stackId="f" fill={COR.contas} maxBarSize={44} isAnimationActive={false}>
                    <LabelList dataKey="total" content={rotuloTopo(d.pontos, 'contas')} />
                  </Bar>
                  <Bar
                    dataKey="parcelas"
                    stackId="f"
                    fill={COR.parcelas}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  >
                    <LabelList dataKey="total" content={rotuloTopo(d.pontos, 'parcelas')} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}

          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
            Compras no cartão que ainda não foram feitas não entram na conta.{' '}
            {d.renda
              ? `Em cima de cada barra: o custo total previsto e, acima dele, quanto sobra da renda líquida de ${formatCurrency(d.renda)} (em vermelho quando falta).`
              : 'Em cima de cada barra: o custo total previsto. Informe a renda líquida para ver quanto sobra em cada mês.'}
          </Typography>
        </>
      )}
    </SectionCard>
  );
}
