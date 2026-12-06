import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Typography, Stack } from '@mui/material';
import { COR_INICIO, NAV_SECTIONS, secaoDe } from '../Layout/navigation';
import { animacao, text } from '../../styles/tokens';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  section?: string;
  actions?: ReactNode;
  inicio?: ReactNode;
}

export function PageHeader({ title, subtitle, section, actions, inicio }: Readonly<PageHeaderProps>) {
  const { pathname } = useLocation();
  const secao = secaoDe(NAV_SECTIONS, pathname);
  const rotulo = secao?.label ?? section;
  const cor = secao?.cor ?? COR_INICIO;
  return (
    <Stack
      component="header"
      direction="row"
      spacing={2}
      sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'flex-end' }, flexWrap: 'wrap' }}
    >
      <Stack direction="row" spacing={1.5} sx={{ minWidth: 0, flex: inicio ? 1 : undefined, alignItems: 'center' }}>
        {inicio}
        <Box sx={{ minWidth: 0 }}>
          {rotulo && (
            <Typography
              variant="body2"
              sx={{
                display: { xs: 'none', sm: 'inline-block' },
                mb: 0.75,
                px: 1.25,
                py: 0.25,
                borderRadius: 999,
                fontSize: '0.6875rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: text.inverse,
                bgcolor: cor,
              }}
            >
              {rotulo}
            </Typography>
          )}
          <Typography
            component="h1"
            variant="h2"
            noWrap={Boolean(inicio)}
            sx={{ fontSize: { xs: '1.375rem', md: '1.5rem' }, animation: animacao.entrada }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mt: 0.5, '&::first-letter': { textTransform: 'uppercase' } }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>
      {actions && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}
