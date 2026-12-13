import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, ButtonBase, Collapse, Typography, Stack } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { layout, palette } from '../../styles/tokens';
import { Tijolo } from '../ui/Tijolo';
import { INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { foco } from './comum';

export function Logo({ compact }: Readonly<{ compact?: boolean }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Tijolo tamanho={compact ? 32 : 36} decorativo />
      {!compact && (
        <Typography noWrap sx={{ fontSize: '1.375rem', fontWeight: 400, color: 'text.secondary', lineHeight: 1 }}>
          Kowalski House
        </Typography>
      )}
    </Stack>
  );
}

/** Item do menu: pílula colada à esquerda, com o fundo "tonal" quando é a tela aberta. */
function estiloDoItem(active: boolean) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 1.75,
    height: 36,
    pl: 3,
    pr: 1.5,
    mb: 0.25,
    borderRadius: '0 999px 999px 0',
    fontSize: '0.875rem',
    fontWeight: active ? 700 : 500,
    textDecoration: 'none',
    color: active ? palette.brand[700] : 'text.secondary',
    bgcolor: active ? palette.brand[50] : 'transparent',
    transition: 'background-color .2s ease',
    '& svg': { fontSize: 20, flexShrink: 0 },
    '&:hover': { bgcolor: active ? palette.brand[50] : palette.gray[100] },
    ...foco,
  } as const;
}

function ItemDoMenu({ item, pathname }: Readonly<{ item: NavItem; pathname: string }>) {
  const active = isActive(pathname, item.to);
  return (
    <Box component={NavLink} to={item.to} aria-current={active ? 'page' : undefined} sx={estiloDoItem(active)}>
      {item.icon}
      {item.label}
    </Box>
  );
}

function TituloDoGrupo({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Typography
      component="h2"
      sx={{ pl: 3, pt: 2, pb: 0.75, fontSize: '0.875rem', fontWeight: 500, color: 'text.primary' }}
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
    <Box component="section" aria-label={section.label} sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
      <ButtonBase
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        aria-controls={id}
        sx={{ ...estiloDoItem(false), width: '100%', justifyContent: 'flex-start' }}
      >
        {section.icon}
        <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>
          {section.label}
        </Box>
        <ExpandMoreIcon sx={{ transition: 'transform .2s', transform: aberto ? 'rotate(180deg)' : 'none' }} />
      </ButtonBase>
      <Collapse in={aberto} id={id}>
        {section.items.map((item) => (
          <ItemDoMenu key={item.to} item={item} pathname={pathname} />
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
        top: layout.topBarHeight,
        bottom: 0,
        left: 0,
        width: layout.sidebarWidth,
        pr: 1.5,
        pt: 1,
        pb: 2,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        zIndex: (t) => t.zIndex.drawer,
      }}
    >
      <ItemDoMenu item={INICIO} pathname={pathname} />
      {sections
        .filter((s) => !s.recolhida)
        .map((section) => (
          <Box key={section.id} component="section" aria-label={section.label}>
            <TituloDoGrupo>{section.label}</TituloDoGrupo>
            {section.items.map((item) => (
              <ItemDoMenu key={item.to} item={item} pathname={pathname} />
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
