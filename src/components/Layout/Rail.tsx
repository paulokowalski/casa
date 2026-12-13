import { NavLink } from 'react-router-dom';
import { Box, Stack } from '@mui/material';
import { Dica } from '../ui/Dica';
import { layout } from '../../styles/tokens';
import { INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { Pilula } from './Pilula';
import { foco } from './comum';

function ItemDoRail({ item, active }: Readonly<{ item: NavItem; active: boolean }>) {
  return (
    <Dica title={item.label} placement="right">
      <Box
        component={NavLink}
        to={item.to}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        sx={{
          width: 64,
          py: 0.5,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.25,
          borderRadius: 2,
          textDecoration: 'none',
          color: active ? 'text.primary' : 'text.secondary',
          fontSize: '0.6875rem',
          fontWeight: active ? 700 : 500,
          ...foco,
        }}
      >
        <Pilula ativa={active} largura={56}>
          {item.icon}
        </Pilula>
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

/** Menu recolhido (telas médias ou quando o usuário recolhe): só os ícones, como o "rail" do Material 3. */
export function Rail({ pathname, sections }: Readonly<{ pathname: string; sections: NavSection[] }>) {
  const grupos: NavItem[][] = [[INICIO], ...sections.map((s) => s.items)];
  return (
    <Stack
      component="nav"
      aria-label="Menu principal"
      sx={{
        position: 'fixed',
        top: layout.topBarHeight,
        bottom: 0,
        left: 0,
        width: layout.railWidth,
        alignItems: 'center',
        pb: 2,
        overflowY: 'auto',
        bgcolor: 'background.default',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      {grupos.map((itens, i) => (
        <Stack
          key={itens[0].to}
          spacing={0.5}
          sx={{ py: 0.75, borderTop: i === 0 ? 0 : 1, borderColor: 'divider', alignItems: 'center' }}
        >
          {itens.map((item) => (
            <ItemDoRail key={item.to} item={item} active={isActive(pathname, item.to)} />
          ))}
        </Stack>
      ))}
    </Stack>
  );
}
