import { Box, IconButton, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { palette, preenchimento } from '../../styles/tokens';
import type { ArAparelho } from '../../types/arCondicionado';
import { MAIOR_TEMPERATURA, MENOR_TEMPERATURA } from './apoio';
import { grauOuTraco } from './rotulos';
import { arcoDoTermostato, desenhoDoTermostato } from './termostato';

const LARGURA_DO_ARCO = 15;
const botaoRedondo = {
  width: 44,
  height: 44,
  color: 'text.primary',
  bgcolor: preenchimento.normal,
  '&:hover': { bgcolor: preenchimento.aoPassar },
} as const;

function Arco({ a }: Readonly<{ a: ArAparelho }>) {
  const { faixa, marcador, destaque } = desenhoDoTermostato(a);
  const cor = destaque ? palette.brand[600] : palette.gray[400];
  return (
    <Box component="svg" viewBox="0 0 200 176" aria-hidden="true" sx={{ width: '100%', display: 'block' }}>
      <g fill="none" strokeLinecap="round" strokeWidth={LARGURA_DO_ARCO}>
        <path d={arcoDoTermostato(0, 1)} stroke={preenchimento.normal} />
        {faixa && <path d={faixa} stroke={palette.brand[300]} />}
      </g>
      {marcador && <circle cx={marcador.x} cy={marcador.y} r={10} fill={palette.white} stroke={cor} strokeWidth={3} />}
    </Box>
  );
}

interface TermostatoProps {
  a: ArAparelho;
  mudando: boolean;
  enviando: boolean;
  mudar: (passo: number) => void;
}

export function Termostato({ a, mudando, enviando, mudar }: Readonly<TermostatoProps>) {
  return (
    <Box>
      <Box sx={{ position: 'relative', width: 210, maxWidth: '100%', mx: 'auto' }}>
        <Arco a={a} />
        <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', pt: 1.5 }}>
          <Typography variant="body2" color="text.secondary" role="status">
            {mudando ? 'Enviando...' : 'Ajustado'}
          </Typography>
          <Typography
            component="span"
            sx={{
              fontSize: '2.25rem',
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: a.ligado ? 'text.primary' : 'text.secondary',
            }}
          >
            {grauOuTraco(a.ajustado)}
          </Typography>
        </Stack>
      </Box>
      <Stack direction="row" spacing={2.5} sx={{ justifyContent: 'center', mt: -2 }}>
        <IconButton
          aria-label={`Baixar temperatura de ${a.nome}`}
          disabled={enviando || a.ajustado === MENOR_TEMPERATURA}
          onClick={() => mudar(-1)}
          sx={botaoRedondo}
        >
          <RemoveIcon />
        </IconButton>
        <IconButton
          aria-label={`Subir temperatura de ${a.nome}`}
          disabled={enviando || a.ajustado === MAIOR_TEMPERATURA}
          onClick={() => mudar(1)}
          sx={botaoRedondo}
        >
          <AddIcon />
        </IconButton>
      </Stack>
    </Box>
  );
}
