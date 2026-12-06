import type { ReactNode } from 'react';
import { Box, Stack } from '@mui/material';

/** Texto longo (domínio, endereço) numa linha só, com reticências e o texto todo no title. */
export function TextoCortado({ texto, mono }: Readonly<{ texto: string; mono?: boolean }>) {
  return (
    <Box
      title={texto}
      sx={{
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        fontFamily: mono ? 'monospace' : undefined,
      }}
    >
      {texto}
    </Box>
  );
}

interface CartaoDaLinhaProps {
  /** Começo da linha (a chave de ativar), à esquerda do texto. */
  inicio?: ReactNode;
  children: ReactNode;
  /** Situação e números, embaixo do texto principal. */
  detalhes?: ReactNode;
  /** Botão da ação da linha, à direita. */
  acao?: ReactNode;
}

/** Uma linha da tabela no celular: o texto principal, os detalhes embaixo e a ação ao lado. */
export function CartaoDaLinha({ inicio, children, detalhes, acao }: Readonly<CartaoDaLinhaProps>) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      {inicio}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {children}
        {detalhes && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 0.5, alignItems: 'center', flexWrap: 'wrap', color: 'text.secondary', fontSize: '0.8125rem' }}
          >
            {detalhes}
          </Stack>
        )}
      </Box>
      {acao}
    </Stack>
  );
}
