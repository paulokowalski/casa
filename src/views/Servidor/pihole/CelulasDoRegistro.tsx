import { Box, IconButton, Typography } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { Dica } from '../../../components/ui/Dica';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { ConsultaPihole } from '../../../types/pihole';
import { TextoCortado } from './CartaoDaLinha';
import type { PedirRegra } from './Ranking';
import { rotuloSituacao, tomSituacao } from './rotulos';
import { regraContraria } from './registro';

export function Dominio({ c }: Readonly<{ c: ConsultaPihole }>) {
  return (
    <>
      <TextoCortado texto={c.dominio ?? '—'} />
      {c.cname && (
        <Typography variant="caption" component="div" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          via {c.cname}
        </Typography>
      )}
    </>
  );
}

export function Aparelho({ c }: Readonly<{ c: ConsultaPihole }>) {
  if (!c.clienteNome || c.clienteNome === c.clienteIp) return <>{c.clienteIp ?? '—'}</>;
  return (
    <>
      <Box>{c.clienteNome}</Box>
      <Typography variant="caption">{c.clienteIp}</Typography>
    </>
  );
}

export function Situacao({ c }: Readonly<{ c: ConsultaPihole }>) {
  return (
    <StatusPill size="sm" tone={tomSituacao(c.situacao, c.bloqueada)} title={c.servidorDns ?? undefined}>
      {rotuloSituacao(c.situacao)}
    </StatusPill>
  );
}

export function BotaoDaRegra({ c, onRegra }: Readonly<{ c: ConsultaPihole; onRegra: PedirRegra }>) {
  if (!c.dominio) return null;
  const dominio = c.dominio;
  return (
    <Dica title={c.bloqueada ? 'Permitir este domínio' : 'Bloquear este domínio'}>
      <IconButton
        size="small"
        aria-label={`${c.bloqueada ? 'Permitir' : 'Bloquear'} ${dominio}`}
        onClick={() => onRegra(dominio, regraContraria(c))}
      >
        {c.bloqueada ? <CheckCircleOutlineIcon fontSize="small" /> : <BlockOutlinedIcon fontSize="small" />}
      </IconButton>
    </Dica>
  );
}
