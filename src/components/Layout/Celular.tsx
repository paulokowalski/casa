import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, Stack, Typography } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { layout, palette } from '../../styles/tokens';
import { INICIO, MAIS_ROTA, findNavItem, secaoDe, type NavSection } from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { Sino } from './Sino';
import { foco, ultimaDoAssunto } from './comum';
import { Logo } from './Menu';
import { Pilula } from './Pilula';

interface ItemDaBarra {
  id: string;
  to: string;
  label: string;
  icon: ReactNode;
}

/** Barra de navegação de baixo do Material 3: ícone na pílula "tonal" e o nome embaixo. */
function BarraDeBaixo({ itens, valor }: Readonly<{ itens: ItemDaBarra[]; valor: string }>) {
  return (
    <Box
      component="nav"
      aria-label="Navegação"
      sx={{
        position: 'fixed',
        inset: 'auto 0 0 0',
        height: `calc(${layout.bottomNavHeight}px + env(safe-area-inset-bottom))`,
        pt: 1.5,
        pb: 'env(safe-area-inset-bottom)',
        bgcolor: palette.gray[50],
        display: 'grid',
        gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))`,
        alignItems: 'start',
        zIndex: (t) => t.zIndex.appBar,
      }}
    >
      {itens.map((item) => {
        const atual = item.id === valor;
        return (
          <Box
            key={item.id}
            component={NavLink}
            to={item.to}
            aria-current={atual ? 'page' : undefined}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 0.5,
              minWidth: 0,
              textDecoration: 'none',
              color: atual ? 'text.primary' : 'text.secondary',
              fontSize: '0.75rem',
              fontWeight: atual ? 700 : 500,
              '&:active > span:first-of-type': { transform: 'scale(.92)' },
              ...foco,
            }}
          >
            <Pilula ativa={atual}>{item.icon}</Pilula>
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

export function MobileChrome({ pathname, sections }: Readonly<{ pathname: string; sections: NavSection[] }>) {
  const principais = sections.filter((s) => !s.recolhida);
  const secao = secaoDe(sections, pathname);
  let valor = 'mais';
  if (pathname === '/') valor = 'inicio';
  else if (secao && !secao.recolhida) valor = secao.id;
  const atual = findNavItem([INICIO, ...sections.flatMap((s) => s.items)], pathname);
  const titulo =
    pathname === MAIS_ROTA ? 'Mais' : ((secao && !secao.recolhida ? secao.label : atual?.label) ?? 'Início');

  const itens: ItemDaBarra[] = [
    { id: 'inicio', to: '/', label: 'Início', icon: INICIO.icon },
    ...principais.map((s) => ({
      id: s.id,
      to: ultimaDoAssunto.get(s.id) ?? s.items[0].to,
      label: s.label,
      icon: s.icon,
    })),
    { id: 'mais', to: MAIS_ROTA, label: 'Mais', icon: <MoreHorizIcon /> },
  ];

  return (
    <>
      <Stack
        component="header"
        direction="row"
        spacing={1}
        sx={{
          position: 'fixed',
          inset: '0 0 auto 0',
          pt: 'calc(8px + env(safe-area-inset-top))',
          pb: 1,
          px: 1.5,
          alignItems: 'center',
          bgcolor: 'background.default',
          zIndex: (t) => t.zIndex.appBar,
        }}
      >
        <Logo compact />
        <Typography component="p" noWrap sx={{ flex: 1, minWidth: 0, fontSize: '1.375rem', fontWeight: 400 }}>
          {titulo}
        </Typography>
        <Sino />
        <UsuarioMenu variante="compacto" />
      </Stack>
      <BarraDeBaixo itens={itens} valor={valor} />
    </>
  );
}
