import { Link as RouterLink } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import { SectionCard } from '../../components/ui/SectionCard';
import { KpiCard } from '../../components/ui/KpiCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill, TrendPill } from '../../components/ui/StatusPill';
import { MONTHS_PT, formatCurrency } from '../../utils/format';
import type { FinancasHome } from './useFinancasHome';

const pct = (v: number) => `${Math.round(v * 100)}%`;

/** Resumo de finanças e cartão da pessoa logada, no mesmo mês que a Gestão Financeira abre (o seguinte).
 * Vencimentos, atrasos e dicas ficam no Resumo do dia, para não repetir. */
export function MinhasFinancas({ financas }: Readonly<{ financas: FinancasHome }>) {
  if (!financas.temPessoa) return null;
  const { estado } = financas;
  const { ano, mes, visao: v } = financas.proximo;
  const carregando = estado === 'carregando';

  return (
    <SectionCard
      title={`Minhas finanças · ${MONTHS_PT[mes - 1]} de ${ano}`}
      subtitle="Contas e cartão do mês que vem"
      action={
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button size="small" component={RouterLink} to="/gestao-cartao">
            Cartão
          </Button>
          <Button size="small" variant="outlined" component={RouterLink} to="/gestao-financeira">
            Finanças
          </Button>
        </Box>
      }
    >
      {estado === 'erro' ? (
        <EmptyState message="Não foi possível carregar suas finanças." compact />
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
              gap: { xs: 1.5, md: 2 },
            }}
          >
            <KpiCard
              label="Total do mês"
              icon={<ReceiptLongOutlinedIcon />}
              tone="brand"
              loading={carregando}
              value={v ? formatCurrency(v.totalMes) : '—'}
              footer={
                v?.variacaoTotal != null ? (
                  <TrendPill value={v.variacaoTotal} positiveIsGood={false} suffix="vs mês anterior" />
                ) : (
                  'contas + cartão'
                )
              }
            />
            <KpiCard
              label="Fatura do cartão"
              icon={<CreditCardOutlinedIcon />}
              tone="violet"
              loading={carregando}
              value={v ? formatCurrency(v.cartaoMes) : '—'}
              footer={
                v && v.qtdCartao > 0
                  ? `${v.qtdCartao} parcela${v.qtdCartao === 1 ? '' : 's'}${v.cartoes.length ? ` · ${v.cartoes.join(', ')}` : ''}`
                  : 'sem compras no cartão'
              }
            />
            <KpiCard
              label="A pagar"
              icon={<EventOutlinedIcon />}
              tone={v && v.aPagar > 0 ? 'warning' : 'success'}
              loading={carregando}
              value={v ? formatCurrency(v.aPagar) : '—'}
              footer={
                !v ? '' : v.aPagar === 0 ? 'tudo pago' : `${v.qtdAPagar} conta${v.qtdAPagar === 1 ? '' : 's'} em aberto`
              }
            />
            <KpiCard
              label="Sobra"
              icon={<AccountBalanceWalletOutlinedIcon />}
              tone={v?.sobra != null && v.sobra < 0 ? 'error' : 'success'}
              loading={carregando}
              value={v?.sobra != null ? formatCurrency(v.sobra) : '—'}
              footer={
                v?.sobraPct != null ? (
                  <StatusPill tone={v.sobraPct < 0 ? 'error' : 'success'}>{pct(v.sobraPct)} da renda</StatusPill>
                ) : (
                  'cadastre a renda em Finanças'
                )
              }
            />
          </Box>
        </Box>
      )}
    </SectionCard>
  );
}
