import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { animacao, layout, palette } from '../../styles/tokens';
import { useAuth } from '../../contexts/AuthContext';
import { isActive, navegacao, secaoDe, type NavSection } from './navigation';
import { MobileChrome } from './Celular';
import { Rail } from './Rail';
import { Sidebar } from './Menu';
import { Topo } from './Topo';
import { foco, ultimaDoAssunto } from './comum';

const CHAVE_RECOLHIDO = 'casa.menuRecolhido';

/** No celular, as telas do assunto aberto em pílulas roláveis, como os filtros do Google. */
function TelasDoAssunto({ pathname, section }: Readonly<{ pathname: string; section: NavSection }>) {
  return (
    <Box
      component="nav"
      aria-label={`Telas de ${section.label}`}
      sx={{ display: 'flex', gap: 1, mb: 2, mx: -2, px: 2, overflowX: 'auto', scrollbarWidth: 'none' }}
    >
      {section.items.map((item) => {
        const active = isActive(pathname, item.to);
        return (
          <Box
            key={item.to}
            component={NavLink}
            to={item.to}
            replace
            aria-current={active ? 'page' : undefined}
            sx={{
              flexShrink: 0,
              height: 32,
              px: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              borderRadius: 2,
              border: 1,
              borderColor: active ? 'transparent' : 'divider',
              fontSize: '0.875rem',
              fontWeight: 500,
              whiteSpace: 'nowrap',
              textDecoration: 'none',
              color: active ? palette.brand[700] : 'text.secondary',
              bgcolor: active ? palette.brand[50] : 'transparent',
              transition: animacao.mola,
              '& svg': { fontSize: 18 },
              ...foco,
            }}
          >
            {item.icon}
            {item.shortLabel}
          </Box>
        );
      })}
    </Box>
  );
}

function useMenuRecolhido(): [boolean, (v: boolean) => void] {
  const [recolhido, setRecolhido] = useState(() => localStorage.getItem(CHAVE_RECOLHIDO) === '1');
  const mudar = (v: boolean) => {
    setRecolhido(v);
    localStorage.setItem(CHAVE_RECOLHIDO, v ? '1' : '0');
  };
  return [recolhido, mudar];
}

export function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const theme = useTheme();
  const { pathname } = useLocation();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { isAdmin } = useAuth();
  const { sections } = navegacao(isAdmin);
  const [recolhido, setRecolhido] = useMenuRecolhido();

  const secao = secaoDe(sections, pathname);
  useEffect(() => {
    if (secao) ultimaDoAssunto.set(secao.id, pathname);
  }, [secao, pathname]);

  const menuLateral = isDesktop && !recolhido;
  const offset = menuLateral ? layout.sidebarWidth : isMobile ? 0 : layout.railWidth;

  let menu: ReactNode;
  if (isMobile) menu = <MobileChrome pathname={pathname} sections={sections} />;
  else
    menu = (
      <>
        <Topo recolhido={!menuLateral} aoAlternarMenu={isDesktop ? () => setRecolhido(!recolhido) : undefined} />
        {menuLateral ? (
          <Sidebar pathname={pathname} sections={sections} />
        ) : (
          <Rail pathname={pathname} sections={sections} />
        )}
      </>
    );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {menu}
      <Box
        component="main"
        sx={{
          ml: `${offset}px`,
          px: { xs: 2, sm: 3 },
          pt: isMobile
            ? `calc(${layout.mobileTopBarHeight + 8}px + env(safe-area-inset-top))`
            : `${layout.topBarHeight + 8}px`,
          pb: isMobile ? `calc(${layout.bottomNavHeight + 24}px + env(safe-area-inset-bottom))` : 5,
          minWidth: 0,
        }}
      >
        <Box sx={{ maxWidth: layout.contentMaxWidth, mx: 'auto' }}>
          {isMobile && secao && !secao.recolhida && secao.items.length > 1 && (
            <TelasDoAssunto pathname={pathname} section={secao} />
          )}
          <Box key={pathname.split('/')[1] ?? ''} sx={{ animation: animacao.entrada }}>
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
