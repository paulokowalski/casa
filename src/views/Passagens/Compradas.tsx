import { useState } from 'react';
import { Checkbox, FormControlLabel, Stack, Typography } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import UndoIcon from '@mui/icons-material/Undo';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { passagensService } from '../../services/passagens';
import type { CompraPassagem } from '../../types/passagens';
import { mensagemDoErro } from '../../utils/erros';
import { dateToISO, formatCurrency, formatDateBR } from '../../utils/format';
import { NOWRAP, datas } from './apoio';
import { comparacaoComAMedia } from './compraDePassagem';

const trecho = (c: CompraPassagem) => `${c.origem} → ${c.destino}`;
const compradaEm = (c: CompraPassagem) => formatDateBR(dateToISO(new Date(c.compradaEm)));

function DiferencaDaMedia({ compra }: Readonly<{ compra: CompraPassagem }>) {
  const { texto, tom } = comparacaoComAMedia(compra);
  return (
    <StatusPill tone={tom} size="sm">
      {texto}
    </StatusPill>
  );
}

const COLUNAS: DataColumn<CompraPassagem>[] = [
  { id: 'rota', header: 'Rota' },
  { id: 'trecho', header: 'Trecho', cellSx: { ...NOWRAP, fontWeight: 500 }, render: trecho },
  { id: 'datas', header: 'Datas', render: datas },
  { id: 'companhia', header: 'Companhia', render: (c) => c.companhia ?? '—' },
  {
    id: 'valorPago',
    header: 'Pago',
    align: 'right',
    cellSx: { ...NOWRAP, fontWeight: 600 },
    render: (c) => formatCurrency(c.valorPago),
  },
  { id: 'media', header: 'Comparação', render: (c) => <DiferencaDaMedia compra={c} /> },
  { id: 'compradaEm', header: 'Comprada em', cellSx: NOWRAP, render: compradaEm },
];

interface CompradasProps {
  compras: CompraPassagem[];
  onEditar: (compra: CompraPassagem) => void;
  onDesfeita: () => void;
}

export function Compradas({ compras, onEditar, onDesfeita }: Readonly<CompradasProps>) {
  const [desfazer, setDesfazer] = useState<CompraPassagem | null>(null);
  const [aberto, setAberto] = useState(false);
  const [tirarDaAgenda, setTirarDaAgenda] = useState(true);
  const [desfazendo, setDesfazendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const perguntar = (compra: CompraPassagem) => {
    setDesfazer(compra);
    setTirarDaAgenda(true);
    setErro(null);
    setAberto(true);
  };

  const confirmar = () => {
    if (!desfazer) return;
    setDesfazendo(true);
    setErro(null);
    passagensService
      .desfazerCompra(desfazer.id, desfazer.naMinhaAgenda && tirarDaAgenda)
      .then(() => {
        setAberto(false);
        onDesfeita();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setDesfazendo(false));
  };

  const menu = (compra: CompraPassagem) => (
    <MenuDeAcoes
      rotulo={`Ações da compra ${trecho(compra)}, ${datas(compra)}`}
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
        <SectionCard title="Compradas" subtitle="O que foi pago e quanto custava em média no dia da compra">
          <DataTable
            ariaLabel="Passagens compradas"
            columns={[...COLUNAS, { id: 'acoes', header: '', align: 'right', render: menu }]}
            rows={compras}
            getRowKey={(c) => c.id}
            renderMobileRow={(c) => (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {trecho(c)} · {formatCurrency(c.valorPago)}
                  </Typography>
                  <DiferencaDaMedia compra={c} />
                  <Typography variant="caption" color="text.secondary">
                    {[datas(c), c.companhia].filter(Boolean).join(' · ')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {c.rota} · comprada em {compradaEm(c)}
                  </Typography>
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
            A compra <b>{desfazer && `${trecho(desfazer)}, ${datas(desfazer)}`}</b> sai da lista. A rota não volta a ser
            buscada sozinha.
          </>
        }
        confirmLabel="Desfazer compra"
        destructive
        loading={desfazendo}
        error={erro}
        onConfirm={confirmar}
        onClose={() => setAberto(false)}
      >
        {desfazer?.naMinhaAgenda && (
          <FormControlLabel
            sx={{ mt: 1.5 }}
            control={<Checkbox checked={tirarDaAgenda} onChange={(e) => setTirarDaAgenda(e.target.checked)} />}
            label="Tirar também da minha Agenda"
          />
        )}
      </ConfirmDialog>
    </>
  );
}
