import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, ButtonBase, Collapse, Typography, Stack } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { layout, preenchimento, surface } from '../../styles/tokens';
import { IconeDeApp } from '../ui/IconeDeApp';
import { Tijolo } from '../ui/Tijolo';
import { COR_INICIO, INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { foco } from './comum';

export function Logo({ compact }: Readonly<{ compact?: boolean }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Tijolo tamanho={compact ? 32 : 36} decorativo />
      {!compact && (
        <Typography noWrap sx={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
          Kowalski House
        </Typography>
      )}
    </Stack>
  );
}

function estiloDoItem(active: boolean) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 1.375,
    minHeight: 40,
    px: 1.25,
    mb: 0.25,
    borderRadius: '10px',
    fontSize: '0.9375rem',
    fontWeight: active ? 600 : 450,
    textDecoration: 'none',
    color: 'text.primary',
    bgcolor: active ? preenchimento.aoPassar : 'transparent',
    transition: 'background-color .2s ease',
    '&:hover': { bgcolor: active ? preenchimento.aoPassar : preenchimento.normal },
    ...foco,
  } as const;
}

function ItemDoMenu({ item, cor, pathname }: Readonly<{ item: NavItem; cor: string; pathname: string }>) {
  const active = isActive(pathname, item.to);
  return (
    <Box component={NavLink} to={item.to} aria-current={active ? 'page' : undefined} sx={estiloDoItem(active)}>
      <IconeDeApp cor={cor}>{item.icon}</IconeDeApp>
      {item.label}
    </Box>
  );
}

function TituloDoGrupo({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Typography
      component="h2"
      sx={{ px: 1.25, pt: 2, pb: 0.625, fontSize: '0.8125rem', fontWeight: 600, color: 'text.secondary' }}
    >
      {children}
    </Typography>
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
    <Box component="section" aria-label={section.label} sx={{ pt: 1 }}>
      <ButtonBase
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls={id}
        sx={{ ...estiloDoItem(false), width: '100%', justifyContent: 'flex-start' }}
      >
        <IconeDeApp cor={section.cor}>{section.icon}</IconeDeApp>
        <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
          {section.label}
        </Box>
        <ExpandMoreIcon sx={{ transition: 'transform .2s', transform: aberto ? 'rotate(180deg)' : 'none' }} />
      </ButtonBase>
      <Collapse in={aberto} id={id}>
        {section.items.map((item) => (
          <ItemDoMenu key={item.to} item={item} cor={section.cor} pathname={pathname} />
        ))}
      </Collapse>
    </Box>
  );
}

export function Sidebar({ pathname, sections }: Readonly<{ pathname: string; sections: NavSection[] }>) {
  return (
    <Box
      component="nav"
      aria-label="Menu principal"
      sx={{
        position: 'fixed',
        top: 0,
        bottom: 0,
        left: 0,
        width: layout.sidebarWidth,
        px: 1.5,
        pt: 2.5,
        pb: 2,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: surface.menu,
        borderRight: 1,
        borderColor: 'divider',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      <Box sx={{ px: 1.25, pb: 2 }}>
        <Logo />
      </Box>
      <ItemDoMenu item={INICIO} cor={COR_INICIO} pathname={pathname} />
      {sections
        .filter((s) => !s.recolhida)
        .map((section) => (
          <Box key={section.id} component="section" aria-label={section.label}>
            <TituloDoGrupo>{section.label}</TituloDoGrupo>
            {section.items.map((item) => (
              <ItemDoMenu key={item.to} item={item} cor={section.cor} pathname={pathname} />
            ))}
          </Box>
        ))}
      <Box sx={{ mt: 'auto', pt: 2 }}>
        {sections
          .filter((s) => s.recolhida)
          .map((section) => (
            <GrupoRecolhido key={section.id} section={section} pathname={pathname} />
          ))}
      </Box>
    </Box>
  );
}
