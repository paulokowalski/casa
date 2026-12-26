import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Box, Stack, Typography } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { preenchimento, shadow, surface, vidro, vidroDoTopo } from '../../styles/tokens';
import { INICIO, MAIS_ROTA, findNavItem, secaoDe, telaDoAssunto, type NavSection } from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { Sino } from './Sino';
import { foco, ultimaDoAssunto } from './comum';
import { Logo } from './Menu';

interface ItemDaBarra {
  id: string;
  to: string;
  label: string;
  icon: ReactNode;
}

function BarraDeBaixo({ itens, valor }: Readonly<{ itens: ItemDaBarra[]; valor: string }>) {
  return (
    <Box
      component="nav"
      aria-label="Navegação"
      sx={{
        position: 'fixed',
        inset: 'auto 12px calc(8px + env(safe-area-inset-bottom)) 12px',
        height: 64,
        p: 0.5,
        borderRadius: 999,
        ...vidro,
        border: `1px solid ${surface.border}`,
        boxShadow: shadow.lg,
        display: 'grid',
        gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))`,
        alignItems: 'stretch',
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
              justifyContent: 'center',
              gap: 0.125,
              borderRadius: 999,
              bgcolor: atual ? preenchimento.normal : 'transparent',
              transition: 'background-color .25s ease',
              '& svg': { fontSize: 25 },
              minWidth: 0,
              textDecoration: 'none',
              color: atual ? 'primary.main' : 'text.primary',
              fontSize: '0.6875rem',
              fontWeight: atual ? 700 : 500,
              ...foco,
            }}
          >
            <Box component="span" aria-hidden="true" sx={{ display: 'flex' }}>
              {item.icon}
            </Box>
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
      to: telaDoAssunto(s, ultimaDoAssunto.get(s.id)),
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
          ...vidroDoTopo,
          zIndex: (t) => t.zIndex.appBar,
        }}
      >
        <Logo compact />
        <Typography
          component="p"
          noWrap
          sx={{ flex: 1, minWidth: 0, fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em' }}
        >
          {titulo}
        </Typography>
        <Sino />
        <UsuarioMenu variante="compacto" />
      </Stack>
      <BarraDeBaixo itens={itens} valor={valor} />
    </>
  );
}
