import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { estiloDica } from '../../styles/tokens';

interface CaixaDicaProps {
  titulo: ReactNode;
  larguraMinima?: number;
  children: ReactNode;
}

/** Caixa das dicas personalizadas dos gráficos (content={...} do Recharts), com o título do ponto. */
export function CaixaDica({ titulo, larguraMinima = 180, children }: Readonly<CaixaDicaProps>) {
  return (
    <Box sx={{ ...estiloDica, minWidth: larguraMinima }}>
      <Typography sx={{ fontWeight: 600, fontSize: '0.8125rem', mb: 0.5 }}>{titulo}</Typography>
      {children}
    </Box>
  );
}

interface LinhaDicaProps {
  rotulo: ReactNode;
  valor: ReactNode;
  /** Cor da linha inteira (rótulo e valor); sem ela, o rótulo fica em cinza. */
  cor?: string;
}

/** Uma linha "rótulo ............ valor" dentro da CaixaDica. */
export function LinhaDica({ rotulo, valor, cor }: Readonly<LinhaDicaProps>) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', mt: 0.5, color: cor }}>
      <Box component="span" sx={{ color: cor ?? 'text.secondary' }}>
        {rotulo}
      </Box>
      <b>{valor}</b>
    </Stack>
  );
}
