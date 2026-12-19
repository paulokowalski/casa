import { Link } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import type { AlertaPreco } from '../../types/precos';
import { formatDateTimeBR } from '../../utils/format';
import { brl } from './apoio';

const COLUNAS_ALERTAS: DataColumn<AlertaPreco>[] = [
  { id: 'em', header: 'Quando', cellSx: { whiteSpace: 'nowrap' }, render: (a) => formatDateTimeBR(a.em) },
  { id: 'produto', header: 'Produto' },
  {
    id: 'preco',
    header: 'Preço',
    align: 'right',
    cellSx: { fontWeight: 600, whiteSpace: 'nowrap' },
    render: (a) => brl(a.preco),
  },
  { id: 'loja', header: 'Loja', render: (a) => a.loja ?? '—' },
  { id: 'motivo', header: 'Motivo', cellSx: { minWidth: 200 }, render: (a) => a.motivos },
  {
    id: 'ver',
    header: '',
    render: (a) =>
      a.url && (
        <Link href={a.url} target="_blank" rel="noopener noreferrer" underline="hover">
          ver
        </Link>
      ),
  },
];

export function AlertasDePrecos({ alertas }: Readonly<{ alertas: AlertaPreco[] }>) {
  if (alertas.length === 0) return null;
  return (
    <SectionCard title="Alertas enviados" subtitle="Preços bons avisados no Telegram">
      <DataTable
        columns={COLUNAS_ALERTAS}
        rows={alertas}
        getRowKey={(a) => `${a.produtoId}|${a.em}`}
        ariaLabel="Alertas enviados"
        dense
        minWidth={640}
      />
    </SectionCard>
  );
}
