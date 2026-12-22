import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { palette } from '../../styles/tokens';

interface IconeDeAppProps {
  cor: string;
  tamanho?: number;
  children: ReactNode;
}

export function IconeDeApp({ cor, tamanho = 28, children }: Readonly<IconeDeAppProps>) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        width: tamanho,
        height: tamanho,
        borderRadius: `${Math.round(tamanho * 0.27)}px`,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        bgcolor: cor,
        color: palette.white,
        '& svg': { fontSize: Math.round(tamanho * 0.64), color: 'inherit' },
      }}
    >
      {children}
    </Box>
  );
}
