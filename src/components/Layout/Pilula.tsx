import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { palette } from '../../styles/tokens';

/** Indicador do item ativo do Material 3: pílula "tonal" atrás do ícone (barra de baixo e rail). */
export function Pilula({
  ativa,
  largura = 64,
  children,
}: Readonly<{ ativa: boolean; largura?: number; children: ReactNode }>) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        width: largura,
        height: 32,
        borderRadius: 999,
        display: 'grid',
        placeItems: 'center',
        color: ativa ? palette.brand[700] : 'inherit',
        bgcolor: ativa ? palette.brand[50] : 'transparent',
        transition: 'background-color .25s ease',
        '& svg': { fontSize: 24, transition: 'transform .35s cubic-bezier(.3,1.5,.5,1)' },
        ...(ativa && { '& svg': { fontSize: 24, transform: 'scale(1.08)' } }),
        '*:hover > &': { bgcolor: ativa ? palette.brand[50] : palette.gray[100] },
      }}
    >
      {children}
    </Box>
  );
}
