import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../contexts/ToastContext';
import { cartoesService } from '../../services/cartoes';
import { animacao, chartPalette, palette, radius, shadow } from '../../styles/tokens';
import type { Cartao } from '../../types/cartoes';
import { FaturasDoCartao } from './FaturasDoCartao';

const GRADE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
  gap: { xs: 2, md: 2.5 },
};

function corDoCartao(nome: string): string {
  let soma = 0;
  for (const letra of nome) soma = (soma * 31 + letra.charCodeAt(0)) % 9973;
  return chartPalette[soma % chartPalette.length];
}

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

  const pedirExclusao = (c: Cartao) => {
    setErroExclusao(null);
    setParaExcluir(c);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <PageHeader
        section="Administração"
        title="Cartões"
        subtitle="Os cartões das compras e o dia em que vence a fatura de cada um (usado na agenda). Clique num cartão para ver as faturas"
      />

      {erro && <AvisoErro mensagem={erro} tentar={carregar} />}

      {carregando && cartoes.length === 0 && <Carregando />}
      {!carregando && !erro && cartoes.length === 0 && (
        <EmptyState message="Nenhum cartão cadastrado. Use o botão Novo cartão para cadastrar o primeiro." />
      )}
      {cartoes.length > 0 && (
        <Box role="list" aria-label="Cartões cadastrados" sx={GRADE}>
          {cartoes.map((c) => (
            <CartaoVisual
              key={c.id}
              cartao={c}
              onAbrir={() => setAberto(c)}
              onEditar={() => setEdicao(c)}
              onExcluir={() => pedirExclusao(c)}
            />
          ))}
        </Box>
      )}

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

function CartaoVisual({
  cartao: c,
  onAbrir,
  onEditar,
  onExcluir,
}: Readonly<{ cartao: Cartao; onAbrir: () => void; onEditar: () => void; onExcluir: () => void }>) {
  const cor = corDoCartao(c.nome);
  const usado = c.compras > 0;
  const botao = {
    color: 'rgba(255, 255, 255, 0.85)',
    '&:hover': { color: palette.white, bgcolor: 'rgba(255, 255, 255, 0.16)' },
  };
  return (
    <Box
      role="listitem"
      sx={{
        position: 'relative',
        aspectRatio: '1.586',
        minHeight: 150,
        borderRadius: `${radius.lg}px`,
        overflow: 'hidden',
        color: palette.white,
        background: `linear-gradient(135deg, ${cor} 0%, color-mix(in srgb, ${cor} 45%, #000) 100%)`,
        boxShadow: shadow.sm,
        transition: animacao.levanta,
        '&:hover': { transform: 'translateY(-3px)', boxShadow: shadow.lg },
        '&::after': {
          content: '""',
          position: 'absolute',
          width: '70%',
          aspectRatio: '1',
          borderRadius: '50%',
          right: '-25%',
          top: '-45%',
          bgcolor: 'rgba(255, 255, 255, 0.08)',
          pointerEvents: 'none',
        },
      }}
    >
      <ButtonBase
        onClick={onAbrir}
        aria-label={`Ver faturas de ${c.nome}`}
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          textAlign: 'left',
          p: 2.25,
          '&:focus-visible': {
            outline: `3px solid ${palette.white}`,
            outlineOffset: -3,
            borderRadius: `${radius.lg}px`,
          },
        }}
      >
        <CreditCardOutlinedIcon sx={{ fontSize: 30, opacity: 0.9 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={c.nome}
            sx={{
              fontWeight: 700,
              fontSize: '1.2rem',
              letterSpacing: '0.04em',
              textShadow: '0 1px 2px rgba(0,0,0,.25)',
            }}
          >
            {c.nome}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5, opacity: 0.9 }}>
            <EventOutlinedIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" sx={{ color: 'inherit' }}>
              {c.diaVencimento ? `Vence dia ${c.diaVencimento}` : 'Sem vencimento: fora da agenda'}
            </Typography>
          </Box>
        </Box>
      </ButtonBase>
      <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', zIndex: 1 }}>
        <Tooltip title="Editar">
          <IconButton size="small" aria-label={`Editar ${c.nome}`} onClick={onEditar} sx={botao}>
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={usado ? 'Cartão com compras não pode ser excluído' : 'Excluir'}>
          <span>
            <IconButton
              size="small"
              aria-label={`Excluir ${c.nome}`}
              onClick={onExcluir}
              disabled={usado}
              sx={{ ...botao, '&.Mui-disabled': { color: 'rgba(255, 255, 255, 0.35)' } }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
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
