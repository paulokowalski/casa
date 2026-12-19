import { alpha } from '@mui/material';
import { corDoAssunto, animacao, tinta, levantaAoPassar } from '../../styles/tokens';

export const tintaSolar = tinta;
export const fundoSolar = alpha(tinta, 0.12);

const semEscalaAoTocarParaOGraficoNaoRecalcularNoSafari = { '&:active': { transform: 'none' } } as const;

export const estiloCartaoSolar = {
  position: 'relative',
  overflow: 'hidden',
  borderRadius: '16px',
  bgcolor: corDoAssunto.casa,
  color: tintaSolar,
  animation: animacao.entrada,
  ...levantaAoPassar,
  ...semEscalaAoTocarParaOGraficoNaoRecalcularNoSafari,
} as const;

export const estiloBotaoSolar = {
  color: tintaSolar,
  bgcolor: fundoSolar,
  fontWeight: 700,
  px: 1.5,
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: alpha(tinta, 0.2) },
} as const;
