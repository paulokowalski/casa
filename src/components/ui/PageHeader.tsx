import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Button, Typography, Stack } from '@mui/material';
import { COR_INICIO, NAV_SECTIONS, secaoDe } from '../Layout/navigation';
import { animacao } from '../../styles/tokens';
import { ATALHO_DA_ACAO, dicaDaAcao, type AcaoPrincipal } from './acaoPrincipal';
import { Dica } from './Dica';

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  section?: string;
  actions?: ReactNode;
  inicio?: ReactNode;
  principal?: AcaoPrincipal;
}

export function PageHeader({ title, subtitle, section, actions, inicio, principal }: Readonly<PageHeaderProps>) {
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
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ display: { xs: 'none', sm: 'flex' }, mb: 0.5, alignItems: 'center', color: 'text.secondary' }}
            >
              <Box aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: cor }} />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {rotulo}
              </Typography>
            </Stack>
          )}
          <Typography
            component="h1"
            variant="h2"
            noWrap={Boolean(inicio)}
            sx={{ fontSize: { xs: '1.625rem', md: '2.125rem' }, animation: animacao.entrada }}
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
      {(actions || principal) && (
        <Stack
          direction="row"
          spacing={1}
          sx={{ display: { xs: actions ? 'flex' : 'none', sm: 'flex' }, flexWrap: 'wrap', alignItems: 'center' }}
        >
          {actions}
          {principal && (
            <Dica title={dicaDaAcao(principal.label)} describeChild>
              <Button
                variant="contained"
                startIcon={principal.icon}
                aria-keyshortcuts={ATALHO_DA_ACAO}
                onClick={principal.onClick}
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              >
                {principal.label}
              </Button>
            </Dica>
          )}
        </Stack>
      )}
    </Stack>
  );
}
