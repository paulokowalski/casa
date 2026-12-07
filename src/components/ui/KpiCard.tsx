import type { ReactNode } from 'react';
import { Box, Paper, Skeleton, Typography, Stack } from '@mui/material';
import { animacao, cascata, levantaAoPassar, shadow, tones, type Tone } from '../../styles/tokens';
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
        ...levantaAoPassar,
        '&:hover .kpi-icone': { transform: 'rotate(-8deg) scale(1.08)' },
        ...cascata(),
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
      <Stack
        direction="row"
        spacing={{ xs: 1, md: 1.25 }}
        sx={{ position: 'relative', alignItems: 'center', minHeight: { xs: 36, md: 32 } }}
      >
        {icon && (
          <Box className="kpi-icone" sx={{ display: 'flex', transition: animacao.mola }}>
            <IconBadge tone={tone} solido>
              {icon}
            </IconBadge>
          </Box>
        )}
        <Typography
          variant="subtitle2"
          component="h3"
          sx={{ lineHeight: 1.3, fontSize: { xs: '0.8125rem', md: undefined }, minWidth: 0, overflowWrap: 'anywhere' }}
        >
          {label}
        </Typography>
      </Stack>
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
            <Stack
              direction="row"
              spacing={1}
              sx={{
                position: 'relative',
                mt: 1.25,
                alignItems: 'center',
                flexWrap: 'wrap',
                color: 'text.secondary',
                fontSize: '0.8125rem',
              }}
            >
              {footer}
            </Stack>
          )}
        </>
      )}
    </Paper>
  );
}
