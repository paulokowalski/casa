import type { ReactNode } from 'react';
import { Box, Paper, Skeleton, Typography } from '@mui/material';
import { animacao, shadow, tones, type Tone } from '../../styles/tokens';
import { IconBadge } from './IconBadge';
import { ValorAnimado } from './ValorAnimado';

interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  footer?: ReactNode;
  loading?: boolean;
}

/** Entrada em cascata dos cartões lado a lado. */
const cascata = Object.fromEntries(
  [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`&:nth-of-type(${n})`, { animationDelay: `${(n - 1) * 70}ms` }]),
);

export function KpiCard({ label, value, icon, tone = 'brand', footer, loading }: Readonly<KpiCardProps>) {
  const t = tones[tone];
  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 4,
        boxShadow: shadow.xs,
        p: { xs: 2, md: 2.5 },
        minWidth: 0,
        bgcolor: t.bg,
        borderColor: t.border,
        animation: animacao.entrada,
        transition: 'transform .25s ease, box-shadow .25s ease',
        '&:hover': { transform: 'translateY(-3px)', boxShadow: shadow.lg },
        '&:hover .kpi-icone': { transform: 'rotate(-8deg) scale(1.08)' },
        ...cascata,
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: -18,
          top: -18,
          width: 72,
          height: 72,
          borderRadius: '50%',
          bgcolor: t.solid,
          opacity: 0.14,
          animation: animacao.flutua,
        }}
      />
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1.25, minHeight: 32 }}>
        {icon && (
          <Box className="kpi-icone" sx={{ display: 'flex', transition: animacao.mola }}>
            <IconBadge tone={tone} solido>
              {icon}
            </IconBadge>
          </Box>
        )}
        <Typography variant="subtitle2" component="h3" sx={{ lineHeight: 1.3 }}>
          {label}
        </Typography>
      </Box>
      {loading ? (
        <>
          <Skeleton width="65%" height={40} sx={{ mt: 0.5 }} />
          <Skeleton width="45%" />
        </>
      ) : (
        <>
          <Typography
            component="p"
            sx={{
              position: 'relative',
              mt: 1,
              color: t.fg,
              fontSize: { xs: '1.25rem', md: '1.625rem' },
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              wordBreak: 'break-word',
            }}
          >
            <ValorAnimado valor={value} />
          </Typography>
          {footer && (
            <Box
              sx={{
                position: 'relative',
                mt: 1.25,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap',
                color: 'text.secondary',
                fontSize: '0.8125rem',
              }}
            >
              {footer}
            </Box>
          )}
        </>
      )}
    </Paper>
  );
}
