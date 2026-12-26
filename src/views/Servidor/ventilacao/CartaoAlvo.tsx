import { Box, Typography, Stack } from '@mui/material';
import { StatusPill } from '../../../components/ui/StatusPill';
import { tones, type Tone } from '../../../styles/tokens';
import { graus } from '../formatos';
import { posicaoNoTermometro, situacao, type Alvo } from './alvosDaVentilacao';

function Termometro({ a, tom }: Readonly<{ a: Alvo; tom: Tone }>) {
  const { liga, desliga } = a.limite ?? { liga: null, desliga: null };
  if (liga === null) return null;
  const pos = (v: number) => posicaoNoTermometro(v, liga);
  return (
    <Box sx={{ position: 'relative', height: 8, borderRadius: 4, bgcolor: 'action.hover', mt: 1.5, mb: 2.5 }}>
      {a.temperatura !== null && !a.repouso && !a.antigo && (
        <Box
          sx={{ position: 'absolute', inset: 0, width: pos(a.temperatura), borderRadius: 4, bgcolor: tones[tom].solid }}
        />
      )}
      {[
        { v: desliga, rotulo: `${desliga}°` },
        { v: liga, rotulo: `${liga}°` },
      ].map(
        (m) =>
          m.v !== null && (
            <Box key={m.rotulo} sx={{ position: 'absolute', left: pos(m.v), top: -3, transform: 'translateX(-1px)' }}>
              <Box sx={{ width: 2, height: 14, bgcolor: 'text.secondary', borderRadius: 1 }} />
              <Typography
                component="span"
                color="text.secondary"
                sx={{
                  position: 'absolute',
                  top: 15,
                  left: 1,
                  transform: 'translateX(-50%)',
                  fontSize: '0.6875rem',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.rotulo}
              </Typography>
            </Box>
          ),
      )}
    </Box>
  );
}

export function CartaoAlvo({ a }: Readonly<{ a: Alvo }>) {
  const s = situacao(a);
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 1.75, minWidth: 0 }}>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" component="h3" noWrap>
            {a.nome}
          </Typography>
          {a.detalhe && (
            <Typography variant="caption" color="text.secondary" noWrap component="p">
              {a.detalhe}
            </Typography>
          )}
        </Box>
        <StatusPill size="sm" tone={s.tom}>
          {s.rotulo}
        </StatusPill>
      </Stack>
      <Typography sx={{ mt: 1, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {a.repouso || a.antigo ? '—' : graus(a.temperatura)}
      </Typography>
      <Typography variant="body2" sx={{ color: s.tom === 'error' ? tones.error.fg : 'text.secondary' }}>
        {s.falta}
      </Typography>
      <Termometro a={a} tom={s.tom} />
      <Typography variant="caption" color="text.secondary" component="p">
        liga em {graus(a.limite?.liga)} · desliga abaixo de {graus(a.limite?.desliga)}
      </Typography>
    </Box>
  );
}
