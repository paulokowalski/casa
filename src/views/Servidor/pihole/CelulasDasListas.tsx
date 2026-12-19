import { IconButton, Link, Switch, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Dica } from '../../../components/ui/Dica';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { ListaPihole } from '../../../types/pihole';
import { numeroBR, SITUACAO_LISTA } from './rotulos';
import { descricaoDaLista } from './listasDoPihole';

type PropsDaLista = Readonly<{ l: ListaPihole }>;

export function ChaveDaLista({
  l,
  alterando,
  onAlternar,
}: Readonly<{ l: ListaPihole; alterando: boolean; onAlternar: (l: ListaPihole) => void }>) {
  return (
    <Switch
      size="small"
      checked={l.ativa}
      disabled={alterando}
      onChange={() => onAlternar(l)}
      slotProps={{ input: { 'aria-label': `${l.ativa ? 'Desativar' : 'Ativar'} ${l.endereco}` } }}
    />
  );
}

export function EnderecoDaLista({ l }: PropsDaLista) {
  return (
    <>
      <Link
        href={l.endereco}
        target="_blank"
        rel="noopener noreferrer"
        underline="hover"
        title={l.endereco}
        sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {l.endereco}
      </Link>
      <Typography variant="caption">{descricaoDaLista(l)}</Typography>
    </>
  );
}

export function SituacaoDaLista({ l }: PropsDaLista) {
  return (
    <StatusPill size="sm" tone={SITUACAO_LISTA[l.situacao].tom}>
      {SITUACAO_LISTA[l.situacao].rotulo}
    </StatusPill>
  );
}

export function DominiosDaLista({ l }: PropsDaLista) {
  return (
    <>
      {numeroBR(l.dominios)}
      {l.dominiosInvalidos > 0 && (
        <Typography variant="caption" component="div">
          {numeroBR(l.dominiosInvalidos)} inválidos
        </Typography>
      )}
    </>
  );
}

export function BotaoRemoverLista({ l, onRemover }: Readonly<{ l: ListaPihole; onRemover: (l: ListaPihole) => void }>) {
  return (
    <Dica title="Remover">
      <IconButton size="small" aria-label={`Remover ${l.endereco}`} onClick={() => onRemover(l)}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Dica>
  );
}
