import type { ReactNode } from 'react';
import { Alert, Typography, Stack } from '@mui/material';

interface SecaoProps {
  id: string;
  titulo: string;
  info?: string;
  acao?: ReactNode;
  erro?: string | null;
  children: ReactNode;
}

/** Bloco da tela com título h2, informação à direita (ou uma ação, como o seletor de dia) e erro. */
export function Secao({ id, titulo, info, acao, erro, children }: Readonly<SecaoProps>) {
  return (
    <Stack component="section" aria-labelledby={`titulo-${id}`} spacing={1.5}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
      >
        <Typography id={`titulo-${id}`} component="h2" variant="h4">
          {titulo}
        </Typography>
        {info && <Typography variant="caption">{info}</Typography>}
        {acao}
      </Stack>
      {erro && <Alert severity="warning">{erro}</Alert>}
      {children}
    </Stack>
  );
}
