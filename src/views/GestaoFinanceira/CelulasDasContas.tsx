import { Link as RouterLink } from 'react-router-dom';
import { Box, Checkbox, IconButton, Link, Typography, Stack } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { StatusPill } from '../../components/ui/StatusPill';
import type { LinhaConta } from '../../lib/financas/visaoMensal';
import type { Fatura, Lancamento } from '../../types/contas';
import { ateLinhas, type Tone } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { AcoesDaLinha } from '../../components/ui/AcoesDaLinha';
import { situacaoDaLinha, vencimentoCurto } from './contas';

export interface AcoesDasContas {
  onEditar: (contaId: string) => void;
  onExcluir: (contaId: string, descricao: string) => void;
  onConfirmarValor: (l: Lancamento) => void;
  onAlternarPaga: (l: Lancamento) => void;
  onAlternarFatura: (f: Fatura) => void;
}

type PropsDaCelula = Readonly<{ l: LinhaConta; acoes: AcoesDasContas }>;

const TIPO: Record<LinhaConta['tipo'], { rotulo: string; tom: Tone }> = {
  RECORRENTE: { rotulo: 'Todo mês', tom: 'neutral' },
  PARCELADA: { rotulo: 'Parcelada', tom: 'brand' },
  UNICA: { rotulo: 'Única', tom: 'neutral' },
  CARTAO: { rotulo: 'Cartão', tom: 'info' },
};

export function ChecagemDaConta({ l, acoes }: PropsDaCelula) {
  const alternar = () => {
    if (l.lancamento) acoes.onAlternarPaga(l.lancamento);
    if (l.fatura) acoes.onAlternarFatura(l.fatura);
  };
  return (
    <Dica title={l.paga ? 'Desmarcar como paga' : 'Marcar como paga'} describeChild>
      <Checkbox
        checked={l.paga}
        onChange={alternar}
        slotProps={{ input: { 'aria-label': `${l.paga ? 'Desmarcar' : 'Marcar'} ${l.descricao} como paga` } }}
        icon={<RadioButtonUncheckedRoundedIcon />}
        checkedIcon={<CheckCircleRoundedIcon />}
      />
    </Dica>
  );
}

export function ValorDaConta({ l, acoes }: PropsDaCelula) {
  const lancamento = l.lancamento;
  if (!lancamento?.valorEstimado || lancamento.paga)
    return (
      <Typography sx={{ fontWeight: 600 }} component="span">
        {formatCurrency(l.valor)}
      </Typography>
    );
  return (
    <Dica title="Valor estimado. Clique para informar o valor real." describeChild>
      <Link
        component="button"
        type="button"
        onClick={() => acoes.onConfirmarValor(lancamento)}
        sx={{ fontWeight: 600 }}
      >
        ≈ {formatCurrency(l.valor)}
      </Link>
    </Dica>
  );
}

function BotaoEditar({ l, acoes }: PropsDaCelula) {
  const lancamento = l.lancamento;
  if (!lancamento) return null;
  return (
    <Dica title="Editar conta">
      <IconButton aria-label={`Editar ${l.descricao}`} onClick={() => acoes.onEditar(lancamento.contaId)}>
        <EditOutlinedIcon fontSize="small" />
      </IconButton>
    </Dica>
  );
}

export function AcoesDaConta({ l, acoes }: PropsDaCelula) {
  const lancamento = l.lancamento;
  if (!lancamento)
    return (
      <Link component={RouterLink} to="/gestao-cartao" variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
        Ver na Gestão de Cartão
      </Link>
    );
  return (
    <AcoesDaLinha>
      <BotaoEditar l={l} acoes={acoes} />
      <Dica title="Excluir ou encerrar">
        <IconButton
          aria-label={`Excluir ${l.descricao}`}
          onClick={() => acoes.onExcluir(lancamento.contaId, l.descricao)}
          sx={{ color: 'error.main' }}
        >
          <DeleteOutlineIcon fontSize="small" />
        </IconButton>
      </Dica>
    </AcoesDaLinha>
  );
}

export function DescricaoDaConta({ l }: Readonly<{ l: LinhaConta }>) {
  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography sx={{ fontWeight: 500 }}>{l.descricao}</Typography>
        <StatusPill tone={TIPO[l.tipo].tom} size="sm">
          {TIPO[l.tipo].rotulo}
        </StatusPill>
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {l.detalhe}
      </Typography>
    </Box>
  );
}

export function SituacaoDaConta({ l, tamanho }: Readonly<{ l: LinhaConta; tamanho?: 'sm' }>) {
  const s = situacaoDaLinha(l);
  return (
    <StatusPill tone={s.tom} size={tamanho}>
      {s.texto}
    </StatusPill>
  );
}

export function LinhaDaContaNoCelular({ l, acoes }: PropsDaCelula) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <ChecagemDaConta l={l} acoes={acoes} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ ...ateLinhas(2), fontWeight: 600 }}>{l.descricao}</Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {l.vencimento ? `${vencimentoCurto(l.vencimento)} · ` : ''}
          {l.detalhe}
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
        <ValorDaConta l={l} acoes={acoes} />
        <Box sx={{ mt: 0.5 }}>
          <SituacaoDaConta l={l} tamanho="sm" />
        </Box>
      </Box>
      {l.lancamento && (
        <IconButton
          aria-label={`Editar ${l.descricao}`}
          onClick={() => l.lancamento && acoes.onEditar(l.lancamento.contaId)}
        >
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      )}
    </Stack>
  );
}
