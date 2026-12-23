import { Box, ButtonBase, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { EmptyState } from '../../components/ui/EmptyState';
import { Grade } from '../../components/ui/Grade';
import { SectionCard } from '../../components/ui/SectionCard';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import type { TotalDaPessoa } from '../../lib/financas/dadosDoMes';
import { palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';

const reais = (valor: number | null) => (valor === null ? 'Não informada' : formatCurrency(valor));

function Valor({ rotulo, texto, negativo }: Readonly<{ rotulo: string; texto: string; negativo?: boolean }>) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" component="p">
        {rotulo}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, color: negativo ? 'error.main' : 'inherit' }}>
        {texto}
      </Typography>
    </Box>
  );
}

function LinhaDaPessoa({ total, aoVer }: Readonly<{ total: TotalDaPessoa; aoVer: (id: number) => void }>) {
  const { id, nome, renda, gastos, sobra } = total;
  return (
    <Box component="li" sx={{ borderTop: `1px solid ${palette.gray[100]}` }}>
      <ButtonBase
        onClick={() => aoVer(id)}
        aria-label={`Ver só ${nome}`}
        sx={{ width: '100%', minHeight: 44, py: 1.5, gap: 1, textAlign: 'left', borderRadius: 2 }}
      >
        <Box sx={{ flex: 1, minWidth: 0, display: { md: 'flex' }, alignItems: 'center', gap: 2 }}>
          <Typography sx={{ fontWeight: 600, flex: { md: '0 0 30%' }, mb: { xs: 0.5, md: 0 } }}>{nome}</Typography>
          <Grade colunas={3} sx={{ gap: 1, flex: 1 }}>
            <Valor rotulo="Renda" texto={reais(renda)} />
            <Valor rotulo="Gastos" texto={formatCurrency(gastos)} />
            <Valor rotulo="Sobra" texto={sobra === null ? '—' : formatCurrency(sobra)} negativo={(sobra ?? 0) < 0} />
          </Grade>
        </Box>
        <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
      </ButtonBase>
    </Box>
  );
}

export function PorPessoa() {
  const { porPessoa, setPessoaId } = useGestaoFinanceira();
  return (
    <SectionCard title="Por pessoa" subtitle="Toque em alguém para ver só o mês dela" aria-label="Por pessoa">
      {porPessoa.length === 0 ? (
        <EmptyState message="Ninguém tem renda nem gasto neste mês." />
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {porPessoa.map((p) => (
            <LinhaDaPessoa key={p.id} total={p} aoVer={setPessoaId} />
          ))}
        </Box>
      )}
    </SectionCard>
  );
}
