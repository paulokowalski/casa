import { useState } from 'react';
import { Stack, Typography } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import UndoIcon from '@mui/icons-material/Undo';
import { DiferencaDaMedia } from '../../components/monitoramento/DiferencaDaMedia';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { SectionCard } from '../../components/ui/SectionCard';
import { precosService } from '../../services/precos';
import type { CompraPreco } from '../../types/precos';
import { mensagemDoErro } from '../../utils/erros';
import { dateToISO, formatCurrency, formatDateBR } from '../../utils/format';
import { vigiandoAte } from './compraDeProduto';

const NOWRAP = { whiteSpace: 'nowrap' } as const;
const vigia = (c: CompraPreco) => vigiandoAte(c, dateToISO(new Date()));

const COLUNAS: DataColumn<CompraPreco>[] = [
  { id: 'produto', header: 'Produto', cellSx: { fontWeight: 500, overflowWrap: 'anywhere' } },
  { id: 'loja', header: 'Loja', cellSx: { overflowWrap: 'anywhere' }, render: (c) => c.loja ?? '—' },
  {
    id: 'valorPago',
    header: 'Pago',
    align: 'right',
    cellSx: { ...NOWRAP, fontWeight: 600 },
    render: (c) => formatCurrency(c.valorPago),
  },
  { id: 'media', header: 'Comparação', render: (c) => <DiferencaDaMedia compra={c} /> },
  {
    id: 'compradoEm',
    header: 'Comprado em',
    render: (c) => (
      <>
        {formatDateBR(c.compradoEm)}
        {vigia(c) && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
            {vigia(c)}
          </Typography>
        )}
      </>
    ),
  },
];

interface CompradosProps {
  compras: CompraPreco[];
  onEditar: (compra: CompraPreco) => void;
  onDesfeita: () => void;
}

export function Comprados({ compras, onEditar, onDesfeita }: Readonly<CompradosProps>) {
  const [desfazer, setDesfazer] = useState<CompraPreco | null>(null);
  const [aberto, setAberto] = useState(false);
  const [desfazendo, setDesfazendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const perguntar = (compra: CompraPreco) => {
    setDesfazer(compra);
    setErro(null);
    setAberto(true);
  };

  const confirmar = () => {
    if (!desfazer) return;
    setDesfazendo(true);
    setErro(null);
    precosService
      .desfazerCompra(desfazer.id)
      .then(() => {
        setAberto(false);
        onDesfeita();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setDesfazendo(false));
  };

  const menu = (compra: CompraPreco) => (
    <MenuDeAcoes
      rotulo={`Ações da compra ${compra.produto}, ${formatDateBR(compra.compradoEm)}`}
      acoes={[
        { rotulo: 'Editar', icone: <EditOutlinedIcon fontSize="small" />, onClick: () => onEditar(compra) },
        {
          rotulo: 'Desfazer compra',
          icone: <UndoIcon fontSize="small" />,
          onClick: () => perguntar(compra),
          perigo: true,
        },
      ]}
    />
  );

  return (
    <>
      {compras.length > 0 && (
        <SectionCard title="Comprados" subtitle="O que foi pago e quanto custava em média no dia da compra">
          <DataTable
            ariaLabel="Produtos comprados"
            columns={[...COLUNAS, { id: 'acoes', header: '', align: 'right', render: menu }]}
            rows={compras}
            getRowKey={(c) => c.id}
            renderMobileRow={(c) => (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {c.produto} · {formatCurrency(c.valorPago)}
                  </Typography>
                  <DiferencaDaMedia compra={c} />
                  <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                    {[c.loja, `comprado em ${formatDateBR(c.compradoEm)}`].filter(Boolean).join(' · ')}
                  </Typography>
                  {vigia(c) && (
                    <Typography variant="caption" color="text.secondary">
                      {vigia(c)}
                    </Typography>
                  )}
                </Stack>
                {menu(c)}
              </Stack>
            )}
            dense
          />
        </SectionCard>
      )}
      <ConfirmDialog
        open={aberto}
        title="Desfazer compra"
        description={
          <>
            A compra de <b>{desfazer?.produto}</b> sai da lista e a vigia acaba, se houver. Produto pausado continua
            pausado.
          </>
        }
        confirmLabel="Desfazer compra"
        destructive
        loading={desfazendo}
        error={erro}
        onConfirm={confirmar}
        onClose={() => setAberto(false)}
      />
    </>
  );
}
