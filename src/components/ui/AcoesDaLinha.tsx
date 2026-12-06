import type { ReactNode } from 'react';
import { Stack } from '@mui/material';

/** Botões de ação de uma linha de tabela (editar, excluir...), encostados à direita. */
export function AcoesDaLinha({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
      {children}
    </Stack>
  );
}
