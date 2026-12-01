import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { animacao } from '../../styles/tokens';
import { Tijolo, type Humor } from './Tijolo';

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
  compact?: boolean;
  humor?: Humor;
  semMascote?: boolean;
}

export function EmptyState({ message, action, compact, humor = 'dormindo', semMascote }: Readonly<EmptyStateProps>) {
  return (
    <Box
      sx={{
        py: compact ? 2 : 4,
        px: 2,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
        animation: animacao.entrada,
      }}
    >
      {!semMascote && <Tijolo humor={humor} tamanho={compact ? 48 : 76} decorativo />}
      <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 420 }}>
        {message}
      </Typography>
      {action}
    </Box>
  );
}
