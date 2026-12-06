import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { Grade } from './Grade';

/** Lista de rótulo e valor em grade (2 colunas no celular, 4 no computador): configuração, ficha técnica... */
export function FichaDeCampos({ itens }: Readonly<{ itens: [string, ReactNode][] }>) {
  return (
    <Grade component="dl" colunas={{ xs: 2, md: 4 }} sx={{ m: 0, gap: 1.5 }}>
      {itens.map(([rotulo, valor]) => (
        <Box key={rotulo} sx={{ minWidth: 0 }}>
          <Typography component="dt" variant="caption" color="text.secondary">
            {rotulo}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 500, overflowWrap: 'anywhere' }}>
            {valor}
          </Typography>
        </Box>
      ))}
    </Grade>
  );
}
