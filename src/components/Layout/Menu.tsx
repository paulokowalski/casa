import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, ButtonBase, Collapse, IconButton, Typography, alpha, Stack } from '@mui/material';
import { Dica } from '../ui/Dica';
import SearchIcon from '@mui/icons-material/Search';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import { animacao, layout, palette, text } from '../../styles/tokens';
import { Tijolo } from '../ui/Tijolo';
import { COR_INICIO, INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { ATALHO, foco } from './comum';

export function Logo({ compact }: Readonly<{ compact?: boolean }>) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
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
    </Stack>
  );
}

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

export function Sidebar({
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
      <Stack direction="row" spacing={1} sx={{ px: 1.5, pb: 2, alignItems: 'center' }}>
        <Logo />
        <Dica title="Recolher o menu">
          <IconButton
            onClick={aoRecolher}
            aria-label="Recolher o menu"
            size="small"
            sx={{ ml: 'auto', color: palette.sidebar.textMuted, '&:hover': { color: palette.sidebar.textActive } }}
          >
            <KeyboardDoubleArrowLeftIcon fontSize="small" />
          </IconButton>
        </Dica>
      </Stack>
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
      <Stack spacing={1.5} sx={{ mt: 'auto', pt: 2 }}>
        {sections
          .filter((s) => s.recolhida)
          .map((section) => (
            <GrupoRecolhido key={section.id} section={section} pathname={pathname} />
          ))}
        <UsuarioMenu variante="sidebar" />
      </Stack>
    </Box>
  );
}
