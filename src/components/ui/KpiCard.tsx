import type { ReactNode } from 'react';
import { Paper, Skeleton, Typography, Stack } from '@mui/material';
import { animacao, cascata, levantaAoPassar, tones, type Tone } from '../../styles/tokens';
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
  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '22px',
        border: 0,
        boxShadow: 'none',
        p: { xs: 2, md: 2.5 },
        minWidth: 0,
        bgcolor: 'background.paper',
        animation: animacao.entrada,
        ...levantaAoPassar,
        ...cascata(),
      }}
    >
      <Stack
        direction="row"
        spacing={{ xs: 1, md: 1.25 }}
        sx={{ position: 'relative', alignItems: 'center', minHeight: { xs: 36, md: 32 } }}
      >
        {icon && (
          <IconBadge tone={tone} size={28}>
            {icon}
          </IconBadge>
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
              color: tone === 'error' ? tones.error.solid : 'text.primary',
              fontSize: { xs: '1.25rem', md: '1.625rem' },
              fontWeight: 700,
              letterSpacing: '-0.03em',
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
