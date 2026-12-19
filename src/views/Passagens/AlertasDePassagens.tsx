import { SectionCard } from '../../components/ui/SectionCard';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import type { AlertaPassagem } from '../../types/passagens';
import { formatDateTimeBR } from '../../utils/format';
import { NOWRAP, brl, datas } from './apoio';
import { chaveDoAlerta } from './telaDePassagens';

const COLUNAS_ALERTAS: DataColumn<AlertaPassagem>[] = [
  { id: 'em', header: 'Quando', cellSx: NOWRAP, render: (a) => formatDateTimeBR(a.em) },
  { id: 'rota', header: 'Rota' },
  { id: 'trecho', header: 'Trecho', cellSx: NOWRAP, render: (a) => `${a.origem} → ${a.destino}` },
  {
    id: 'datas',
    header: 'Datas',
    cellSx: NOWRAP,
    render: datas,
  },
  { id: 'preco', header: 'Preço', align: 'right', cellSx: { fontWeight: 600 }, render: (a) => brl(a.preco) },
];

export function AlertasDePassagens({ alertas }: Readonly<{ alertas: AlertaPassagem[] }>) {
  if (alertas.length === 0) return null;
  return (
    <SectionCard title="Alertas enviados" subtitle="Passagens baratas avisadas no Telegram">
      <DataTable
        columns={COLUNAS_ALERTAS}
        rows={alertas}
        getRowKey={chaveDoAlerta}
        ariaLabel="Alertas enviados"
        dense
        minWidth={560}
      />
    </SectionCard>
  );
}
