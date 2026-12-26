import type { ReactNode } from 'react';
import { Box, Skeleton, Typography, Stack } from '@mui/material';
import { AvisoErro } from '../../../components/ui/AvisoErro';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { Tone } from '../../../styles/tokens';
import type { EventoServidor } from '../../../types/servidor';
import { dataHora } from '../formatos';
import { TOM_NIVEL, ROTULO_TIPO } from './apoio';

/** Linha rótulo · valor, com o valor opcionalmente numa pílula colorida. */
export function Item({
  rotulo,
  valor,
  tom,
  dica,
}: Readonly<{ rotulo: ReactNode; valor: ReactNode; tom?: Tone; dica?: string }>) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem' }}
    >
      <Box component="span" sx={{ color: 'text.secondary', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {rotulo}
      </Box>
      <Box
        component="span"
        sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}
        title={dica}
      >
        {tom ? (
          <StatusPill size="sm" tone={tom} title={dica}>
            {valor}
          </StatusPill>
        ) : (
          valor
        )}
      </Box>
    </Stack>
  );
}

export function Subtitulo({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Typography variant="caption" component="p" sx={{ mt: 0.5, fontWeight: 600 }}>
      {children}
    </Typography>
  );
}

interface ListaEventosProps {
  eventos: EventoServidor[] | null;
  vazio: string;
  erro?: string | null;
  tentar?: () => void;
}

export function ListaEventos({ eventos, vazio, erro, tentar }: Readonly<ListaEventosProps>) {
  if (erro && !eventos) return <AvisoErro mensagem={erro} tentar={tentar} />;
  if (!eventos) return <Skeleton variant="rounded" height={120} />;
  return (
    <Stack spacing={1}>
      {erro && <AvisoErro mensagem={erro} tentar={tentar} />}
      {eventos.length > 0 ? <LinhasDeEventos eventos={eventos} /> : !erro && <EmptyState message={vazio} compact />}
    </Stack>
  );
}

function LinhasDeEventos({ eventos }: Readonly<{ eventos: EventoServidor[] }>) {
  return (
    <Stack spacing={0.75} sx={{ maxHeight: 420, overflowY: 'auto', pr: 0.5 }}>
      {eventos.map((e, i) => (
        <Box
          key={`${e.quando}-${i}`}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '86px 1fr', sm: '96px 92px 1fr' },
            gap: 1,
            alignItems: 'center',
            fontSize: '0.8125rem',
          }}
        >
          <Box component="span" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
            {dataHora(e.quando)}
          </Box>
          <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
            <StatusPill size="sm" tone={TOM_NIVEL[e.nivel] ?? 'neutral'}>
              {ROTULO_TIPO[e.tipo] ?? e.tipo}
            </StatusPill>
          </Box>
          <Box component="span" sx={{ minWidth: 0, wordBreak: 'break-word' }}>
            {e.mensagem}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
