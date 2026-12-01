import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  AppBar,
  Box,
  ButtonBase,
  Collapse,
  IconButton,
  Toolbar,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import { animacao, corDoAssunto, curva, layout, palette, text } from '../../styles/tokens';
import { Tijolo } from '../ui/Tijolo';
import { useAuth } from '../../contexts/AuthContext';
import {
  COR_INICIO,
  findNavItem,
  INICIO,
  isActive,
  MAIS_ROTA,
  navegacao,
  secaoDe,
  type NavItem,
  type NavSection,
} from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { BuscaRapida } from './BuscaRapida';

const CHAVE_RECOLHIDO = 'casa.menuRecolhido';
const ATALHO = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
const ultimaDoAssunto = new Map<string, string>();

function Logo({ compact }: Readonly<{ compact?: boolean }>) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <Tijolo tamanho={compact ? 34 : 38} decorativo />
      {!compact && (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{ fontWeight: 700, fontSize: '0.9375rem', color: palette.sidebar.textActive, lineHeight: 1.2 }}
          >
            Kowalski House
          </Typography>
          <Typography sx={{ fontSize: '0.75rem', color: palette.sidebar.textMuted }}>Gestão residencial</Typography>
        </Box>
      )}
    </Box>
  );
}

const foco = { '&:focus-visible': { outline: `2px solid ${palette.sidebar.accent}`, outlineOffset: 2 } };

function IconeDoItem({ cor, active, children }: Readonly<{ cor: string; active: boolean; children: ReactNode }>) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        width: 28,
        height: 28,
        borderRadius: 2,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: animacao.mola,
        bgcolor: active ? cor : alpha(cor, 0.14),
        color: active ? text.inverse : cor,
        transform: active ? 'rotate(-8deg) scale(1.08)' : 'none',
        '& svg': { fontSize: 18 },
      }}
    >
      {children}
    </Box>
  );
}

function ItemDoMenu({ item, pathname, cor }: Readonly<{ item: NavItem; pathname: string; cor: string }>) {
  const active = isActive(pathname, item.to);
  return (
    <Box
      component={NavLink}
      to={item.to}
      aria-current={active ? 'page' : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        height: 42,
        px: 1,
        mb: 0.25,
        borderRadius: 2.5,
        fontSize: '0.875rem',
        fontWeight: active ? 700 : 500,
        textDecoration: 'none',
        color: active ? palette.sidebar.textActive : palette.sidebar.text,
        bgcolor: active ? alpha(cor, 0.18) : 'transparent',
        transition: 'background-color .2s ease, transform .2s ease',
        '&:hover': {
          bgcolor: active ? alpha(cor, 0.22) : palette.sidebar.hover,
          color: palette.sidebar.textActive,
          transform: 'translateX(3px)',
        },
        ...foco,
      }}
    >
      <IconeDoItem cor={cor} active={active}>
        {item.icon}
      </IconeDoItem>
      {item.label}
    </Box>
  );
}

function TituloDoGrupo({ children, cor }: Readonly<{ children: ReactNode; cor: string }>) {
  return (
    <Typography
      component="h2"
      sx={{
        px: 1.5,
        pt: 2,
        pb: 0.75,
        fontSize: '0.6875rem',
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: cor,
      }}
    >
      {children}
    </Typography>
  );
}

function BotaoBuscar({ aoBuscar }: Readonly<{ aoBuscar: () => void }>) {
  return (
    <ButtonBase
      onClick={aoBuscar}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        height: 40,
        px: 1.5,
        borderRadius: 2,
        border: `1px solid ${palette.gray[100]}`,
        bgcolor: palette.sidebar.hover,
        color: palette.sidebar.textMuted,
        fontSize: '0.875rem',
        justifyContent: 'flex-start',
        '&:hover': { color: palette.sidebar.text },
        ...foco,
      }}
    >
      <SearchIcon sx={{ fontSize: 18 }} />
      <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
        Buscar…
      </Box>
      <Box
        component="kbd"
        sx={{
          fontFamily: 'inherit',
          fontSize: '0.6875rem',
          border: `1px solid ${palette.gray[200]}`,
          borderRadius: 1,
          px: 0.75,
          py: 0.125,
        }}
      >
        {ATALHO}
      </Box>
    </ButtonBase>
  );
}

function GrupoRecolhido({ section, pathname }: Readonly<{ section: NavSection; pathname: string }>) {
  const dentro = section.items.some((i) => isActive(pathname, i.to));
  const [aberto, setAberto] = useState(dentro);
  useEffect(() => {
    if (dentro) setAberto(true);
  }, [dentro]);
  const id = `grupo-${section.id}`;
  return (
    <Box component="section" aria-label={section.label} sx={{ borderTop: `1px solid ${palette.gray[50]}`, pt: 1 }}>
      <ButtonBase
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls={id}
        sx={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          height: 40,
          px: 1.5,
          borderRadius: 2,
          color: palette.sidebar.textMuted,
          fontSize: '0.875rem',
          fontWeight: 500,
          '& > svg:first-of-type': { fontSize: 20, color: section.cor },
          '&:hover': { bgcolor: palette.sidebar.hover, color: palette.sidebar.text },
          ...foco,
        }}
      >
        {section.icon}
        <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
          {section.label}
        </Box>
        <ExpandMoreIcon
          sx={{ fontSize: 18, transition: 'transform .2s', transform: aberto ? 'rotate(180deg)' : 'none' }}
        />
      </ButtonBase>
      <Collapse in={aberto} id={id}>
        <Box sx={{ pt: 0.5 }}>
          {section.items.map((item) => (
            <ItemDoMenu key={item.to} item={item} pathname={pathname} cor={section.cor} />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}

function Sidebar({
  pathname,
  sections,
  aoBuscar,
  aoRecolher,
}: Readonly<{ pathname: string; sections: NavSection[]; aoBuscar: () => void; aoRecolher: () => void }>) {
  return (
    <Box
      component="nav"
      aria-label="Menu principal"
      sx={{
        position: 'fixed',
        inset: '0 auto 0 0',
        width: layout.sidebarWidth,
        bgcolor: palette.sidebar.bg,
        px: 1.5,
        py: 2.5,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      <Box sx={{ px: 1.5, pb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Logo />
        <Tooltip title="Recolher o menu">
          <IconButton
            onClick={aoRecolher}
            aria-label="Recolher o menu"
            size="small"
            sx={{ ml: 'auto', color: palette.sidebar.textMuted, '&:hover': { color: palette.sidebar.textActive } }}
          >
            <KeyboardDoubleArrowLeftIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      <BotaoBuscar aoBuscar={aoBuscar} />
      <Box sx={{ pt: 2 }}>
        <ItemDoMenu item={INICIO} pathname={pathname} cor={COR_INICIO} />
      </Box>
      {sections
        .filter((s) => !s.recolhida)
        .map((section) => (
          <Box key={section.id} component="section" aria-label={section.label}>
            <TituloDoGrupo cor={section.cor}>{section.label}</TituloDoGrupo>
            {section.items.map((item) => (
              <ItemDoMenu key={item.to} item={item} pathname={pathname} cor={section.cor} />
            ))}
          </Box>
        ))}
      <Box sx={{ mt: 'auto', pt: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {sections
          .filter((s) => s.recolhida)
          .map((section) => (
            <GrupoRecolhido key={section.id} section={section} pathname={pathname} />
          ))}
        <UsuarioMenu variante="sidebar" />
      </Box>
    </Box>
  );
}

function BotaoDoRail({
  label,
  active,
  cor,
  children,
  to,
  onClick,
}: Readonly<{
  label: string;
  active?: boolean;
  cor?: string;
  children: ReactNode;
  to?: string;
  onClick?: () => void;
}>) {
  const sx = {
    width: 48,
    height: 48,
    borderRadius: 2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: active && cor ? text.inverse : (cor ?? palette.sidebar.text),
    bgcolor: active && cor ? cor : 'transparent',
    transition: animacao.mola,
    transform: active ? 'scale(1.06)' : 'none',
    flexShrink: 0,
    '& svg': { fontSize: 22 },
    '&:hover': { bgcolor: active && cor ? cor : palette.sidebar.hover, transform: 'scale(1.06)' },
    ...foco,
  };
  return (
    <Tooltip title={label} placement="right">
      {to ? (
        <Box component={NavLink} to={to} aria-label={label} aria-current={active ? 'page' : undefined} sx={sx}>
          {children}
        </Box>
      ) : (
        <ButtonBase onClick={onClick} aria-label={label} sx={sx}>
          {children}
        </ButtonBase>
      )}
    </Tooltip>
  );
}

function Rail({
  pathname,
  sections,
  aoBuscar,
  aoExpandir,
}: Readonly<{ pathname: string; sections: NavSection[]; aoBuscar: () => void; aoExpandir?: () => void }>) {
  const grupos: { cor: string; itens: NavItem[] }[] = [
    { cor: COR_INICIO, itens: [INICIO] },
    ...sections.map((s) => ({ cor: s.cor, itens: s.items })),
  ];
  return (
    <Box
      component="nav"
      aria-label="Menu principal"
      sx={{
        position: 'fixed',
        inset: '0 auto 0 0',
        width: layout.railWidth,
        bgcolor: palette.sidebar.bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.5,
        py: 2,
        overflowY: 'auto',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      <Box sx={{ mb: 1.5 }}>
        <Logo compact />
      </Box>
      <BotaoDoRail label={`Buscar (${ATALHO})`} onClick={aoBuscar}>
        <SearchIcon />
      </BotaoDoRail>
      {grupos.map(({ cor, itens }, i) => (
        <Box
          key={itens[0].to}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0.5,
            pt: 0.75,
            mt: i === 0 ? 0 : 0.25,
            borderTop: i === 0 ? 0 : `1px solid ${palette.gray[50]}`,
          }}
        >
          {itens.map((item) => (
            <BotaoDoRail key={item.to} label={item.label} to={item.to} cor={cor} active={isActive(pathname, item.to)}>
              {item.icon}
            </BotaoDoRail>
          ))}
        </Box>
      ))}
      <Box sx={{ mt: 'auto', pt: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
        {aoExpandir && (
          <BotaoDoRail label="Abrir o menu" onClick={aoExpandir}>
            <KeyboardDoubleArrowRightIcon />
          </BotaoDoRail>
        )}
        <UsuarioMenu variante="compacto" />
      </Box>
    </Box>
  );
}

interface ItemDaBarra {
  id: string;
  to: string;
  label: string;
  icon: ReactNode;
  cor: string;
}

function BarraDeBaixo({ itens, valor }: Readonly<{ itens: ItemDaBarra[]; valor: string }>) {
  const indice = Math.max(
    0,
    itens.findIndex((i) => i.id === valor),
  );
  const largura = `((100% - 8px) / ${itens.length})`;
  const ativo = itens[indice];
  return (
    <Box
      component="nav"
      aria-label="Navegação"
      sx={{
        position: 'fixed',
        left: 10,
        right: 10,
        bottom: 'calc(10px + env(safe-area-inset-bottom))',
        height: layout.bottomNavHeight,
        p: '4px',
        borderRadius: 6,
        border: `1px solid ${palette.gray[100]}`,
        bgcolor: alpha(palette.sidebar.bg, 0.94),
        backdropFilter: 'blur(10px)',
        boxShadow: '0 14px 30px -10px rgba(0,0,0,.8)',
        display: 'grid',
        gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))`,
        zIndex: (t) => t.zIndex.appBar,
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          top: 4,
          bottom: 4,
          left: `calc(4px + ${indice} * ${largura})`,
          width: `calc(${largura})`,
          borderRadius: 5,
          bgcolor: alpha(ativo.cor, 0.2),
          transition: `left .45s ${curva.deslize}, background-color .3s ease`,
        }}
      />
      {itens.map((item) => {
        const atual = item.id === valor;
        return (
          <Box
            key={item.id}
            component={NavLink}
            to={item.to}
            aria-current={atual ? 'page' : undefined}
            sx={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.25,
              minWidth: 0,
              textDecoration: 'none',
              borderRadius: 5,
              color: atual ? item.cor : palette.sidebar.textMuted,
              fontSize: '0.6875rem',
              fontWeight: atual ? 700 : 500,
              transition: animacao.mola,
              '& svg': {
                fontSize: 22,
                transition: animacao.mola,
                transform: atual ? 'translateY(-1px) scale(1.12)' : 'none',
              },
              '&:active': { transform: 'scale(.9)' },
              ...foco,
            }}
          >
            {item.icon}
            <Box
              component="span"
              sx={{ maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {item.label}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function MobileChrome({
  pathname,
  sections,
  aoBuscar,
}: Readonly<{ pathname: string; sections: NavSection[]; aoBuscar: () => void }>) {
  const principais = sections.filter((s) => !s.recolhida);
  const secao = secaoDe(sections, pathname);
  const atual = findNavItem([INICIO, ...sections.flatMap((s) => s.items)], pathname);
  let valor = 'mais';
  if (pathname === '/') valor = 'inicio';
  else if (secao && !secao.recolhida) valor = secao.id;
  const titulo =
    pathname === MAIS_ROTA ? 'Mais' : ((secao && !secao.recolhida ? secao.label : atual?.label) ?? 'Início');

  const itens: ItemDaBarra[] = [
    { id: 'inicio', to: '/', label: 'Início', icon: INICIO.icon, cor: COR_INICIO },
    ...principais.map((s) => ({
      id: s.id,
      to: ultimaDoAssunto.get(s.id) ?? s.items[0].to,
      label: s.label,
      icon: s.icon,
      cor: s.cor,
    })),
    { id: 'mais', to: MAIS_ROTA, label: 'Mais', icon: <MoreHorizIcon />, cor: corDoAssunto.admin },
  ];

  return (
    <>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper', pt: 'env(safe-area-inset-top)' }}
      >
        <Toolbar sx={{ minHeight: `${layout.mobileTopBarHeight}px !important`, gap: 1, px: 2 }}>
          <Logo compact />
          <Typography component="p" noWrap sx={{ fontWeight: 600, fontSize: '1.0625rem', ml: 0.5 }}>
            {titulo}
          </Typography>
          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <IconButton onClick={aoBuscar} aria-label="Buscar ou ir para uma tela">
              <SearchIcon />
            </IconButton>
            <UsuarioMenu variante="compacto" />
          </Box>
        </Toolbar>
      </AppBar>
      <BarraDeBaixo itens={itens} valor={valor} />
    </>
  );
}

function TelasDoAssunto({ pathname, section }: Readonly<{ pathname: string; section: NavSection }>) {
  return (
    <Box
      component="nav"
      aria-label={`Telas de ${section.label}`}
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${section.items.length}, minmax(0, 1fr))`,
        p: 0.5,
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
              height: 40,
              borderRadius: 2.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 0.75,
              fontSize: '0.875rem',
              fontWeight: active ? 600 : 500,
              textDecoration: 'none',
              color: active ? text.inverse : 'text.secondary',
              bgcolor: active ? section.cor : 'transparent',
              transition: animacao.mola,
              '& svg': { fontSize: 18, color: active ? 'inherit' : section.cor },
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
