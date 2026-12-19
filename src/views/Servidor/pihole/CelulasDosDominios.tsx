import { IconButton, Switch, Typography } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Dica } from '../../../components/ui/Dica';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { DominioPihole } from '../../../types/pihole';
import { TextoCortado } from './CartaoDaLinha';
import { rotuloDaAcao } from './dominiosDoPihole';

type PropsDoDominio = Readonly<{ d: DominioPihole }>;

export function ChaveDoDominio({
  d,
  alterando,
  onAlternar,
}: Readonly<{ d: DominioPihole; alterando: boolean; onAlternar: (d: DominioPihole) => void }>) {
  return (
    <Switch
      size="small"
      checked={d.ativo}
      disabled={alterando}
      onChange={() => onAlternar(d)}
      slotProps={{ input: { 'aria-label': `${d.ativo ? 'Desativar' : 'Ativar'} ${d.dominio}` } }}
    />
  );
}

export function NomeDoDominio({ d }: PropsDoDominio) {
  return <TextoCortado texto={d.dominio} mono={d.forma === 'REGEX'} />;
}

export function NomeEComentario({ d }: PropsDoDominio) {
  return (
    <>
      <NomeDoDominio d={d} />
      {d.comentario && <Typography variant="caption">{d.comentario}</Typography>}
    </>
  );
}

export function AcaoDoDominio({ d }: PropsDoDominio) {
  return (
    <StatusPill size="sm" tone={d.tipo === 'PERMITIDO' ? 'success' : 'error'}>
      {rotuloDaAcao(d)}
    </StatusPill>
  );
}

export function BotaoRemoverDominio({
  d,
  onRemover,
}: Readonly<{ d: DominioPihole; onRemover: (d: DominioPihole) => void }>) {
  return (
    <Dica title="Remover">
      <IconButton size="small" aria-label={`Remover ${d.dominio}`} onClick={() => onRemover(d)}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Dica>
  );
}
