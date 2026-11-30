import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { animacao, text, tones, type Tone } from '../../styles/tokens';

interface IconBadgeProps {
  tone?: Tone;
  size?: number;
  /** Fundo na cor cheia do tom (para os cartões coloridos). */
  solido?: boolean;
  children: ReactNode;
}

export function IconBadge({ tone = 'brand', size = 32, solido, children }: Readonly<IconBadgeProps>) {
  const t = tones[tone];
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        borderRadius: 2,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: solido ? t.solid : t.bg,
        color: solido ? text.inverse : t.solid,
        transition: animacao.mola,
        '& svg': { fontSize: Math.round(size * 0.56) },
      }}
    >
      {children}
    </Box>
  );
}
