import { NavLink } from 'react-router-dom';
import { Box, Stack } from '@mui/material';
import { Dica } from '../ui/Dica';
import { IconeDeApp } from '../ui/IconeDeApp';
import { layout, preenchimento, surface } from '../../styles/tokens';
import { COR_INICIO, INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { Logo } from './Menu';
import { foco } from './comum';

function ItemDoRail({ item, cor, active }: Readonly<{ item: NavItem; cor: string; active: boolean }>) {
  return (
    <Dica title={item.label} placement="right">
      <Box
        component={NavLink}
        to={item.to}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        sx={{
          width: 64,
          py: 0.75,
          bgcolor: active ? preenchimento.aoPassar : 'transparent',
          '&:hover': { bgcolor: preenchimento.normal },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.25,
          borderRadius: '12px',
          textDecoration: 'none',
          color: active ? 'text.primary' : 'text.secondary',
          fontSize: '0.6875rem',
          fontWeight: active ? 700 : 500,
          ...foco,
        }}
      >
        <IconeDeApp cor={cor} tamanho={32}>
          {item.icon}
        </IconeDeApp>
        <Box
          component="span"
          sx={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {item.shortLabel}
        </Box>
      </Box>
    </Dica>
  );
}

export function Rail({ pathname, sections }: Readonly<{ pathname: string; sections: NavSection[] }>) {
  const grupos = [{ cor: COR_INICIO, itens: [INICIO] }, ...sections.map((s) => ({ cor: s.cor, itens: s.items }))];
  return (
    <Stack
      component="nav"
      aria-label="Menu principal"
      sx={{
        position: 'fixed',
        top: 0,
        bottom: 0,
        left: 0,
        width: layout.railWidth,
        alignItems: 'center',
        pt: 2,
        pb: 2,
        overflowY: 'auto',
        bgcolor: surface.menu,
        borderRight: 1,
        borderColor: 'divider',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      <Logo compact />
      {grupos.map(({ cor, itens }, i) => (
        <Stack
          key={itens[0].to}
          spacing={0.5}
          sx={{ py: 0.75, borderTop: i === 0 ? 0 : 1, borderColor: 'divider', alignItems: 'center' }}
        >
          {itens.map((item) => (
            <ItemDoRail key={item.to} item={item} cor={cor} active={isActive(pathname, item.to)} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}
