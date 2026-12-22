import type { ReactNode } from 'react';
import { Box, Paper, Typography, type SxProps, type Theme, Stack } from '@mui/material';
import { animacao, cascata } from '../../styles/tokens';

interface SectionCardProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  padding?: 'default' | 'flush';
  children: ReactNode;
  sx?: SxProps<Theme>;
  'aria-label'?: string;
}

export function SectionCard({
  title,
  subtitle,
  action,
  padding = 'default',
  children,
  sx,
  ...rest
}: Readonly<SectionCardProps>) {
  const hasHeader = Boolean(title || subtitle || action);
  const flush = padding === 'flush';

  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label={rest['aria-label']}
      sx={[
        {
          borderRadius: '22px',
          border: 0,
          boxShadow: 'none',
          minWidth: 0,
          animation: animacao.entrada,
          animationDelay: '120ms',
          ...cascata(80, 8),
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {hasHeader && (
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            rowGap: 1,
            px: { xs: 2, md: 3 },
            pt: { xs: 2, md: 2.5 },
            pb: flush ? 2 : 0,
          }}
        >
          <Box sx={{ minWidth: 0, flex: '1 1 180px' }}>
            {title && (
              <Typography component="h2" variant="h5">
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          {action}
        </Stack>
      )}
      <Box
        sx={
          flush
            ? { flex: 1 }
            : { flex: 1, px: { xs: 2, md: 3 }, pb: { xs: 2, md: 2.5 }, pt: hasHeader ? 2 : { xs: 2, md: 2.5 } }
        }
      >
        {children}
      </Box>
    </Paper>
  );
}
