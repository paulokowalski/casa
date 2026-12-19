import { Box, Skeleton, Typography, Stack } from '@mui/material';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { CategoryBars } from './CategoryBars';
import { ShareBar } from './ShareBar';
import { axisProps, tooltipProps } from '../../../components/charts/chartTheme';
import { useGestaoCartao } from '../../../contexts/GestaoCartaoContext';
import { colors } from '../../../styles/colors';
import { palette } from '../../../styles/tokens';
import { capitalize, formatCurrency, formatPercent } from '../../../utils/format';
import { faixaDoDia, maiorValor, subtituloDosMaiores, type FaixaDoDia } from './graficosDoCartao';

export function PorCategoria({
  selecionada,
  onSelecionar,
}: Readonly<{ selecionada: string | null; onSelecionar: (c: string | null) => void }>) {
  const { analise, loading } = useGestaoCartao();
  return (
    <SectionCard title="Por categoria" subtitle="Variação vs média de 3 meses · clique para filtrar">
      {loading || !analise ? (
        <Skeleton variant="rounded" height={250} />
      ) : analise.categorias.length === 0 ? (
        <EmptyState message="Nenhum gasto no período." />
      ) : (
        <CategoryBars itens={analise.categorias} selecionada={selecionada} onSelecionar={onSelecionar} />
      )}
    </SectionCard>
  );
}

export function PorCartao() {
  const { analise, loading } = useGestaoCartao();
  return (
    <SectionCard title="Por cartão" subtitle="Concentração do gasto no mês" sx={{ height: '100%' }}>
      {loading || !analise ? (
        <Skeleton variant="rounded" height={140} />
      ) : analise.cartoes.length === 0 ? (
        <EmptyState message="Sem dados." compact />
      ) : (
        <ShareBar itens={analise.cartoes} />
      )}
    </SectionCard>
  );
}

const COR_DA_FAIXA: Record<FaixaDoDia, string> = {
  alta: colors.chart.primary,
  media: palette.brand[300],
  baixa: colors.chart.primarySoft,
};

export function PorDiaDaSemana() {
  const { analise, loading } = useGestaoCartao();
  const max = analise ? maiorValor(analise.diasSemana) : 0;
  return (
    <SectionCard title="Por dia da semana" subtitle="Compras à vista, pela data da compra" sx={{ height: '100%' }}>
      {loading || !analise ? (
        <Skeleton variant="rounded" height={150} />
      ) : max <= 0 ? (
        <EmptyState message="Sem compras à vista no período." compact />
      ) : (
        <Box sx={{ height: 150 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analise.diasSemana} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="dia" {...axisProps} />
              <Tooltip {...tooltipProps} formatter={(v) => [formatCurrency(Number(v)), 'Gasto']} />
              <Bar dataKey="valor" radius={[4, 4, 0, 0]}>
                {analise.diasSemana.map((d) => (
                  <Cell key={d.dia} fill={COR_DA_FAIXA[faixaDoDia(d.valor, max)]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </SectionCard>
  );
}

export function MaioresGastos() {
  const { analise, loading } = useGestaoCartao();
  return (
    <SectionCard
      title="Maiores gastos do mês"
      subtitle={analise ? subtituloDosMaiores(analise.topGastos.length, formatPercent(analise.pctTop5)) : undefined}
      sx={{ height: '100%' }}
    >
      {loading || !analise ? (
        <Skeleton variant="rounded" height={150} />
      ) : analise.topGastos.length === 0 ? (
        <EmptyState message="Sem dados." compact />
      ) : (
        <Stack component="ol" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {analise.topGastos.map((t, i) => (
            <Stack component="li" key={`${t.nome}-${i}`} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" color="text.primary" sx={{ flex: 1, minWidth: 0 }} noWrap>
                {capitalize(t.nome)}{' '}
                <Box component="span" sx={{ color: 'text.secondary' }}>
                  · {capitalize(t.detalhe)}
                </Box>
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {formatCurrency(t.valor)}
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </SectionCard>
  );
}
