import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { animacao, layout, text } from '../../styles/tokens';
import { useAuth } from '../../contexts/AuthContext';
import { isActive, navegacao, secaoDe, type NavSection } from './navigation';
import { BuscaRapida } from './BuscaRapida';
import { MobileChrome } from './Celular';
import { Rail } from './Rail';
import { Sidebar } from './Menu';
import { foco, ultimaDoAssunto } from './comum';

const CHAVE_RECOLHIDO = 'casa.menuRecolhido';

function TelasDoAssunto({ pathname, section }: Readonly<{ pathname: string; section: NavSection }>) {
  const empilhado = section.items.length > 3;
  return (
    <Box
      component="nav"
      aria-label={`Telas de ${section.label}`}
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${section.items.length}, minmax(0, 1fr))`,
        p: 0.5,
        gap: 0.25,
        mb: 2,
        borderRadius: 3,
        bgcolor: 'background.paper',
        border: 1,
        borderColor: 'divider',
      }}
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
              height: empilhado ? 56 : 40,
              minWidth: 0,
              px: 0.25,
              borderRadius: 2.5,
              display: 'flex',
              flexDirection: empilhado ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: empilhado ? 0.25 : 0.75,
              fontSize: empilhado ? '0.75rem' : '0.875rem',
              lineHeight: 1.2,
              fontWeight: active ? 600 : 500,
              textDecoration: 'none',
              color: active ? text.inverse : 'text.secondary',
              bgcolor: active ? section.cor : 'transparent',
              transition: animacao.mola,
              '& svg': { fontSize: empilhado ? 20 : 18, flexShrink: 0, color: active ? 'inherit' : section.cor },
              ...foco,
            }}
          >
            {item.icon}
            <Box
              component="span"
              sx={{ minWidth: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {item.shortLabel}
            </Box>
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
  const [buscando, setBuscando] = useState(false);

  const secao = secaoDe(sections, pathname);
  useEffect(() => {
    if (secao) ultimaDoAssunto.set(secao.id, pathname);
  }, [secao, pathname]);

  useEffect(() => {
    const atalho = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBuscando(true);
      }
    };
    window.addEventListener('keydown', atalho);
    return () => window.removeEventListener('keydown', atalho);
  }, []);

  const abrirBusca = () => setBuscando(true);
  const menuLateral = isDesktop && !recolhido;
  const offset = menuLateral ? layout.sidebarWidth : isMobile ? 0 : layout.railWidth;

  let menu: ReactNode;
  if (isMobile) menu = <MobileChrome pathname={pathname} sections={sections} aoBuscar={abrirBusca} />;
  else if (menuLateral)
    menu = (
      <Sidebar pathname={pathname} sections={sections} aoBuscar={abrirBusca} aoRecolher={() => setRecolhido(true)} />
    );
  else
    menu = (
      <Rail
        pathname={pathname}
        sections={sections}
        aoBuscar={abrirBusca}
        aoExpandir={isDesktop ? () => setRecolhido(false) : undefined}
      />
    );

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {menu}
      <BuscaRapida aberta={buscando} aoFechar={() => setBuscando(false)} sections={sections} />
      <Box
        component="main"
        sx={{
          ml: `${offset}px`,
          px: { xs: 2, sm: 3, lg: 4 },
          pt: isMobile ? `calc(${layout.mobileTopBarHeight + 16}px + env(safe-area-inset-top))` : { sm: 3, lg: 4 },
          pb: isMobile ? `calc(${layout.bottomNavHeight + 34}px + env(safe-area-inset-bottom))` : 5,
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
