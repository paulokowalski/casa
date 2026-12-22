import { animacao, ceuDeNoite, palette } from '../../styles/tokens';

const CEU_DE_DIA = 'linear-gradient(178deg, #1a62b0 0%, #2f7cc6 48%, #5b9ad6 100%)';

export const tintaSolar = palette.white;
export const fundoSolar = 'rgba(255, 255, 255, 0.2)';
export const corDoSol = '#fff3c4';

export const estiloDoCeu = (noite: boolean) =>
  ({
    position: 'relative',
    overflow: 'hidden',
    borderRadius: '26px',
    background: noite ? ceuDeNoite : CEU_DE_DIA,
    color: tintaSolar,
    animation: animacao.entrada,
  }) as const;

export const estiloBotaoSolar = {
  color: tintaSolar,
  bgcolor: fundoSolar,
  fontWeight: 600,
  px: 1.5,
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.32)' },
} as const;
