import { useMemo, useState } from 'react';
import { Chip, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import type { LinhaConta } from '../../lib/financas/visaoMensal';
import { MONTHS_PT, formatCurrency } from '../../utils/format';
import { filtrarContas, filtrosDasContas, subtituloDasContas, vencimentoCurto, type FiltroContas } from './contas';
import {
  AcoesDaConta,
  ChecagemDaConta,
  DescricaoDaConta,
  LinhaDaContaNoCelular,
  SituacaoDaConta,
  ValorDaConta,
  type AcoesDasContas,
} from './CelulasDasContas';

function colunasDasContas(acoes: AcoesDasContas): DataColumn<LinhaConta>[] {
  return [
    { id: 'paga', header: 'Paga', width: 56, render: (l) => <ChecagemDaConta l={l} acoes={acoes} /> },
    { id: 'conta', header: 'Conta', render: (l) => <DescricaoDaConta l={l} /> },
    { id: 'categoria', header: 'Categoria', render: (l) => <Chip size="small" label={l.categoria} /> },
    { id: 'vencimento', header: 'Vencimento', render: (l) => vencimentoCurto(l.vencimento) },
    { id: 'valor', header: 'Valor', align: 'right', render: (l) => <ValorDaConta l={l} acoes={acoes} /> },
    { id: 'situacao', header: 'Situação', render: (l) => <SituacaoDaConta l={l} /> },
    { id: 'acoes', header: '', align: 'right', width: 112, render: (l) => <AcoesDaConta l={l} acoes={acoes} /> },
  ];
}

export function ContasTable(acoes: Readonly<AcoesDasContas>) {
  const { visao: v, loading, mes } = useGestaoFinanceira();
  const [filtro, setFiltro] = useState<FiltroContas>('todas');

  const linhas = useMemo(() => v?.linhas ?? [], [v]);
  const visiveis = useMemo(() => filtrarContas(linhas, filtro), [linhas, filtro]);
  const nomeMes = MONTHS_PT[mes - 1]?.toLowerCase();

  return (
    <SectionCard
      title={`Contas de ${nomeMes}`}
      subtitle={subtituloDasContas(v)}
      action={
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
          {filtrosDasContas(linhas).map((c) => (
            <Chip
              key={c.id}
              label={c.rotulo}
              onClick={() => setFiltro(c.id)}
              color={filtro === c.id ? 'primary' : 'default'}
              variant={filtro === c.id ? 'filled' : 'outlined'}
            />
          ))}
        </Stack>
      }
      padding="flush"
    >
      <DataTable
        ariaLabel={`Contas de ${nomeMes}`}
        columns={colunasDasContas(acoes)}
        rows={visiveis}
        getRowKey={(l) => l.chave}
        loading={loading}
        minWidth={900}
        defaultRowsPerPage={25}
        emptyMessage="Nenhuma conta neste mês. Use “Nova conta” para cadastrar."
        rowSx={(l) => (l.tipo === 'CARTAO' ? { bgcolor: 'grey.50' } : undefined)}
        footer={
          v ? (
            <Typography variant="body2" color="text.secondary">
              Total do mês <b>{formatCurrency(v.totalMes)}</b>
            </Typography>
          ) : undefined
        }
        renderMobileRow={(l) => <LinhaDaContaNoCelular l={l} acoes={acoes} />}
      />
    </SectionCard>
  );
}
