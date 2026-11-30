import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Typography } from '@mui/material';
import { COR_INICIO, NAV_SECTIONS, secaoDe } from '../Layout/navigation';
import { text } from '../../styles/tokens';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  section?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, section, actions }: Readonly<PageHeaderProps>) {
  const { pathname } = useLocation();
  // A etiqueta é o assunto do menu (nome e cor); `section` só vale para telas fora do menu.
  const secao = secaoDe(NAV_SECTIONS, pathname);
  const rotulo = secao?.label ?? section;
  const cor = secao?.cor ?? COR_INICIO;
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'flex-end' },
        gap: 2,
        flexWrap: 'wrap',
      }}
    >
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
        <Typography component="h1" variant="h2" sx={{ fontSize: { xs: '1.375rem', md: '1.5rem' } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography
            variant="body1"
            sx={{ color: 'text.secondary', mt: 0.5, '&::first-letter': { textTransform: 'uppercase' } }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>{actions}</Box>}
    </Box>
  );
}
