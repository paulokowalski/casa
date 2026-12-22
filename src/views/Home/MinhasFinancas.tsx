import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Stack } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { PainelDoMes, type NumeroDoMes } from '../../components/financas/PainelDoMes';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill, TrendPill } from '../../components/ui/StatusPill';
import { fatiasDoMes } from '../../lib/financas/fatiasDoMes';
import { MONTHS_PT, formatCurrency } from '../../utils/format';
import type { FinancasHome } from '../../hooks/useFinancasHome';

type VisaoDoMes = FinancasHome['proximo']['visao'];

const pct = (v: number) => `${Math.round(v * 100)}%`;
const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? '' : 's'}`;
const dinheiro = (v: number | null | undefined) => (v != null ? formatCurrency(v) : '—');

function rodapeDaFatura(v: VisaoDoMes): string {
  if (!v || v.qtdCartao === 0) return 'sem compras no cartão';
  return plural(v.qtdCartao, 'parcela') + (v.cartoes.length ? ` · ${v.cartoes.join(', ')}` : '');
}

function rodapeDoAPagar(v: VisaoDoMes): string {
  if (!v) return '';
  return v.aPagar === 0 ? 'tudo pago' : `${plural(v.qtdAPagar, 'conta')} em aberto`;
}

function numerosDoMes(v: VisaoDoMes): NumeroDoMes[] {
  return [
    {
      id: 'contas',
      rotulo: 'Contas fixas',
      valor: dinheiro(v?.contasMes),
      rodape: v ? plural(v.qtdContas, 'conta') : '',
    },
    { id: 'cartao', rotulo: 'Fatura do cartão', valor: dinheiro(v?.cartaoMes), rodape: rodapeDaFatura(v) },
    {
      id: 'sobra',
      rotulo: 'Sobra',
      valor: dinheiro(v?.sobra),
      negativo: v?.sobra != null && v.sobra < 0,
      rodape:
        v?.sobraPct != null ? (
          <StatusPill tone={v.sobraPct < 0 ? 'error' : 'success'}>{pct(v.sobraPct)} da renda</StatusPill>
        ) : (
          'cadastre a renda em Finanças'
        ),
    },
    { id: 'aPagar', rotulo: 'A pagar', valor: dinheiro(v?.aPagar), rodape: rodapeDoAPagar(v) },
  ];
}

export function MinhasFinancas({ financas }: Readonly<{ financas: FinancasHome }>) {
  if (!financas.temPessoa) return null;
  const { estado } = financas;
  const { ano, mes, visao: v } = financas.proximo;

  return (
    <SectionCard
      title={`Minhas finanças · ${MONTHS_PT[mes - 1]} de ${ano}`}
      subtitle="Contas e cartão do mês que vem"
      padding="flush"
      action={
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          <Button size="small" component={RouterLink} to="/gestao-cartao">
            Cartão
          </Button>
          <Button size="small" variant="outlined" component={RouterLink} to="/gestao-financeira">
            Finanças
          </Button>
        </Stack>
      }
    >
      {estado === 'erro' ? (
        <EmptyState message="Não foi possível carregar suas finanças." compact />
      ) : (
        <Box sx={{ mt: -2 }}>
          <PainelDoMes
            rotulo="Números do mês que vem"
            total={dinheiro(v?.totalMes)}
            rodapeDoTotal={
              v?.variacaoTotal != null ? (
                <>
                  <TrendPill value={v.variacaoTotal} positiveIsGood={false} />
                  <span>vs mês anterior</span>
                </>
              ) : (
                'contas + cartão'
              )
            }
            fatias={fatiasDoMes(v)}
            numeros={numerosDoMes(v)}
            colunas={{ xs: 2, md: 4 }}
            carregando={estado === 'carregando'}
          />
        </Box>
      )}
    </SectionCard>
  );
}
