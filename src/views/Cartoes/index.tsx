import { useCallback, useEffect, useState } from 'react';
import { Box, Button, CircularProgress, IconButton, Link, Stack, TextField, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { StatusPill } from '../../components/ui/StatusPill';
import { useToast } from '../../contexts/ToastContext';
import { cartoesService } from '../../services/cartoes';
import type { Cartao } from '../../types/cartoes';
import { FaturasDoCartao } from './FaturasDoCartao';

const vencimento = (c: Cartao) => (c.diaVencimento ? `Dia ${c.diaVencimento}` : null);
const compras = (n: number) => `${n} ${n === 1 ? 'compra' : 'compras'}`;

export function CartoesView() {
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<Cartao | 'novo' | null>(null);
  const [aberto, setAberto] = useState<Cartao | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Cartao | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);
  const { notify } = useToast();

  const carregar = useCallback(() => {
    setCarregando(true);
    setErro(null);
    cartoesService
      .listar()
      .then(setCartoes)
      .catch((e: Error) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(carregar, [carregar]);

  async function excluir() {
    if (!paraExcluir) return;
    setExcluindo(true);
    setErroExclusao(null);
    try {
      await cartoesService.excluir(paraExcluir.id);
      notify('Cartão excluído.');
      setParaExcluir(null);
      carregar();
    } catch (e) {
      setErroExclusao((e as Error).message);
    } finally {
      setExcluindo(false);
    }
  }

  const acoes = (c: Cartao) => (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
      <Tooltip title="Ver faturas">
        <IconButton aria-label={`Faturas de ${c.nome}`} onClick={() => setAberto(c)}>
          <ReceiptLongOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Editar">
        <IconButton aria-label={`Editar ${c.nome}`} onClick={() => setEdicao(c)}>
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={c.compras > 0 ? 'Cartão com compras não pode ser excluído' : 'Excluir'}>
        <span>
          <IconButton
            aria-label={`Excluir ${c.nome}`}
            onClick={() => {
              setErroExclusao(null);
              setParaExcluir(c);
            }}
            disabled={c.compras > 0}
            sx={{ color: 'error.main' }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  );

  const nome = (c: Cartao) => (
    <Link
      component="button"
      underline="always"
      onClick={() => setAberto(c)}
      aria-label={`Ver faturas de ${c.nome}`}
      sx={{ fontWeight: 'inherit', fontSize: 'inherit', textAlign: 'left' }}
    >
      {c.nome}
    </Link>
  );

  const vencimentoPill = (c: Cartao) =>
    vencimento(c) ? (
      <StatusPill tone="success" size="sm">
        {vencimento(c)}
      </StatusPill>
    ) : (
      <StatusPill tone="warning" size="sm" title="Sem o dia, a fatura deste cartão não entra na agenda">
        Sem vencimento
      </StatusPill>
    );

  const columns: DataColumn<Cartao>[] = [
    { id: 'nome', header: 'Cartão', render: (c) => <Typography sx={{ fontWeight: 500 }}>{nome(c)}</Typography> },
    { id: 'vencimento', header: 'Vencimento da fatura', render: vencimentoPill },
    {
      id: 'compras',
      header: 'Compras',
      align: 'right',
      render: (c) => <Typography sx={{ color: 'text.secondary' }}>{compras(c.compras)}</Typography>,
    },
    { id: 'acoes', header: '', align: 'right', width: 152, render: acoes },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        section="Administração"
        title="Cartões"
        subtitle="Os cartões das compras e o dia em que vence a fatura de cada um (usado na agenda). Clique no cartão para ver as faturas"
      />

      {erro && <AvisoErro mensagem={erro} tentar={carregar} />}

      <SectionCard
        title="Cartões cadastrados"
        subtitle={`${cartoes.length} ${cartoes.length === 1 ? 'cartão' : 'cartões'}`}
        padding="flush"
      >
        <DataTable
          columns={columns}
          rows={cartoes}
          getRowKey={(c) => c.id}
          loading={carregando}
          minWidth={560}
          emptyMessage="Nenhum cartão cadastrado."
          renderMobileRow={(c) => (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>{nome(c)}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {compras(c.compras)}
                </Typography>
                {vencimentoPill(c)}
              </Box>
              {acoes(c)}
            </Box>
          )}
        />
      </SectionCard>

      <Modal
        open={edicao !== null}
        onClose={() => setEdicao(null)}
        title={edicao === 'novo' ? 'Novo cartão' : 'Editar cartão'}
      >
        {edicao !== null && (
          <Formulario
            key={edicao === 'novo' ? 'novo' : edicao.id}
            cartao={edicao === 'novo' ? null : edicao}
            onFechar={() => setEdicao(null)}
            onSalvo={(mensagem) => {
              setEdicao(null);
              notify(mensagem);
              carregar();
            }}
          />
        )}
      </Modal>

      <Modal
        open={aberto !== null}
        onClose={() => setAberto(null)}
        title={`Faturas · ${aberto?.nome ?? ''}`}
        maxWidth="md"
      >
        {aberto && <FaturasDoCartao key={aberto.id} cartao={aberto} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(paraExcluir)}
        title="Excluir cartão"
        description={
          <>
            Excluir o cartão <b>{paraExcluir?.nome}</b>?
          </>
        }
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExclusao}
        onConfirm={excluir}
        onClose={() => setParaExcluir(null)}
      />

      <FloatingAction label="Novo cartão" icon={<AddIcon />} onClick={() => setEdicao('novo')} />
    </Box>
  );
}

function Formulario({
  cartao,
  onFechar,
  onSalvo,
}: Readonly<{ cartao: Cartao | null; onFechar: () => void; onSalvo: (mensagem: string) => void }>) {
  const [nome, setNome] = useState(cartao?.nome ?? '');
  const [dia, setDia] = useState(cartao?.diaVencimento ? String(cartao.diaVencimento) : '');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const diaNumero = dia === '' ? null : Number(dia);
  const diaValido = diaNumero === null || (Number.isInteger(diaNumero) && diaNumero >= 1 && diaNumero <= 31);
  const pode = nome.trim().length > 0 && diaValido && !ocupado;

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const dados = { nome: nome.trim(), diaVencimento: diaNumero };
      if (cartao) await cartoesService.atualizar(cartao.id, dados);
      else await cartoesService.criar(dados);
      onSalvo(cartao ? 'Cartão salvo.' : 'Cartão cadastrado.');
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ pt: 0.5 }}>
      <TextField
        label="Nome do cartão"
        placeholder="NUBANK, INTER..."
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        required
        autoFocus
        slotProps={{ htmlInput: { maxLength: 60 } }}
      />
      <TextField
        label="Dia de vencimento da fatura"
        type="number"
        value={dia}
        onChange={(e) => setDia(e.target.value)}
        error={!diaValido}
        helperText={
          diaValido ? 'A fatura entra na agenda de cada pessoa nesse dia. Vazio: fica fora da agenda' : 'De 1 a 31'
        }
        slotProps={{ htmlInput: { min: 1, max: 31 } }}
      />
      {erro && <AvisoErro mensagem={erro} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button onClick={onFechar} disabled={ocupado}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={salvar}
          disabled={!pode}
          startIcon={ocupado ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {cartao ? 'Salvar' : 'Cadastrar'}
        </Button>
      </Stack>
    </Stack>
  );
}
