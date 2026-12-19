import { Box, Typography, useMediaQuery, useTheme } from '@mui/material';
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
import { BarrasPorMes } from '../../components/charts/BarrasPorMes';
import { compactNumber, axisProps, gridProps, yAxisProps } from '../../components/charts/chartTheme';
import { CaixaDica, LinhaDica } from '../../components/charts/DicaGrafico';
import type { ProximosMeses as Dados } from '../../lib/financas/proximosMeses';
import { rotuloMesAno, rotuloMesLongo } from '../../lib/financas/parcelas';
import { palette, tones } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { COR_LIVRE, COR_PARCELAS, escalaDasBarras } from './textosDosProximosMeses';

function Dica({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as Dados['pontos'][number];
  return (
    <CaixaDica titulo={rotuloMesLongo(p.idx)} larguraMinima={200}>
      <LinhaDica rotulo="Parcelas" valor={formatCurrency(p.total)} />
      {p.livre > 0 && <LinhaDica rotulo="Livre no orçamento" valor={formatCurrency(p.livre)} cor={tones.success.fg} />}
    </CaixaDica>
  );
}

const totalNoTopo = (pontos: Dados['pontos'], naBaseDoLivre: boolean) => (p: LabelProps) => {
  const ponto = p.index === undefined ? undefined : pontos[p.index];
  if (!ponto?.total) return null;
  const temLivre = ponto.livre > 0;
  if (naBaseDoLivre !== temLivre) return null;
  const y = naBaseDoLivre ? Number(p.y) + Number(p.height) : Number(p.y);
  return (
    <text
      x={Number(p.x) + Number(p.width) / 2}
      y={y - 6}
      textAnchor="middle"
      fontSize={11}
      fontWeight={600}
      fill={palette.gray[700]}
    >
      {compactNumber(ponto.total)}
    </text>
  );
};

function BarrasCelular({ d }: Readonly<{ d: Dados }>) {
  return (
    <BarrasPorMes
      aria-label="Parcelas por mês"
      escala={escalaDasBarras(d)}
      larguraValor={74}
      linhas={d.pontos.map((p) => ({
        chave: p.idx,
        rotulo: rotuloMesAno(p.idx),
        segmentos: [
          { valor: p.total, cor: COR_PARCELAS },
          {
            valor: p.livre,
            cor: COR_LIVRE.fill,
            tracejado: COR_LIVRE.stroke,
            dica: `Livre: ${formatCurrency(p.livre)}`,
          },
        ],
        valor: (
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            {p.total > 0 ? formatCurrency(p.total, true) : '—'}
          </Typography>
        ),
      }))}
    />
  );
}

export function GraficoDosProximosMeses({ d }: Readonly<{ d: Dados }>) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  return celular ? (
    <BarrasCelular d={d} />
  ) : (
    <Box sx={{ height: 330, minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={d.pontos} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="rotulo" {...axisProps} interval="preserveStartEnd" minTickGap={4} fontSize={11} />
          <YAxis {...yAxisProps} width={48} tickFormatter={compactNumber} />
          <Tooltip cursor={{ fill: palette.gray[100] }} content={Dica} />
          {d.orcamento && (
            <ReferenceLine
              zIndex={250}
              y={d.orcamento}
              stroke={tones.error.solid}
              strokeDasharray="6 4"
              strokeWidth={1.5}
            />
          )}
          <Bar
            dataKey="total"
            name="Parcelas"
            stackId="p"
            fill={COR_PARCELAS}
            maxBarSize={44}
            radius={d.orcamento ? undefined : [4, 4, 0, 0]}
            isAnimationActive={false}
          >
            <LabelList dataKey="total" content={totalNoTopo(d.pontos, false)} />
          </Bar>
          {d.orcamento && (
            <Bar
              dataKey="livre"
              name="Livre"
              stackId="p"
              fill={COR_LIVRE.fill}
              stroke={COR_LIVRE.stroke}
              strokeDasharray="4 3"
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
              isAnimationActive={false}
            >
              <LabelList dataKey="total" content={totalNoTopo(d.pontos, true)} />
            </Bar>
          )}
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
