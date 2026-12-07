import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, ButtonBase, Stack } from '@mui/material';
import { Dica } from '../ui/Dica';
import SearchIcon from '@mui/icons-material/Search';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import { animacao, layout, palette, text } from '../../styles/tokens';
import { COR_INICIO, INICIO, isActive, type NavItem, type NavSection } from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { ATALHO, foco } from './comum';
import { Logo } from './Menu';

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
    <Dica title={label} placement="right">
      {to ? (
        <Box component={NavLink} to={to} aria-label={label} aria-current={active ? 'page' : undefined} sx={sx}>
          {children}
        </Box>
      ) : (
        <ButtonBase onClick={onClick} aria-label={label} sx={sx}>
          {children}
        </ButtonBase>
      )}
    </Dica>
  );
}

export function Rail({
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
    <Stack
      component="nav"
      aria-label="Menu principal"
      spacing={0.5}
      sx={{
        position: 'fixed',
        inset: '0 auto 0 0',
        width: layout.railWidth,
        bgcolor: palette.sidebar.bg,
        alignItems: 'center',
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
        <Stack
          key={itens[0].to}
          spacing={0.5}
          sx={{ pt: 0.75, mt: i === 0 ? 0 : 0.25, borderTop: i === 0 ? 0 : `1px solid ${palette.gray[50]}` }}
        >
          {itens.map((item) => (
            <BotaoDoRail key={item.to} label={item.label} to={item.to} cor={cor} active={isActive(pathname, item.to)}>
              {item.icon}
            </BotaoDoRail>
          ))}
        </Stack>
      ))}
      <Stack spacing={1} sx={{ mt: 'auto', pt: 1, alignItems: 'center' }}>
        {aoExpandir && (
          <BotaoDoRail label="Abrir o menu" onClick={aoExpandir}>
            <KeyboardDoubleArrowRightIcon />
          </BotaoDoRail>
        )}
        <UsuarioMenu variante="compacto" />
      </Stack>
    </Stack>
  );
}
