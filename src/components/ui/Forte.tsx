import type { ReactNode } from 'react';
import { Box } from '@mui/material';

/** Trecho em negrito dentro de um texto, na cor do texto principal (ou na cor pedida). */
export function Forte({ children, cor = 'text.primary' }: Readonly<{ children: ReactNode; cor?: string }>) {
  return (
    <Box component="b" sx={{ color: cor }}>
      {children}
    </Box>
  );
}
