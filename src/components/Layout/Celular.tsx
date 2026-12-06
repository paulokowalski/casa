import { type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { AppBar, Box, IconButton, Toolbar, Typography, alpha, Stack } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { animacao, corDoAssunto, curva, layout, palette, shadow } from '../../styles/tokens';
import { COR_INICIO, findNavItem, INICIO, MAIS_ROTA, secaoDe, type NavSection } from './navigation';
import { UsuarioMenu } from './UsuarioMenu';
import { foco, ultimaDoAssunto } from './comum';
import { Logo } from './Menu';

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
        boxShadow: shadow.lg,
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

export function MobileChrome({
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
          <Stack direction="row" spacing={0.5} sx={{ ml: 'auto', alignItems: 'center' }}>
            <IconButton onClick={aoBuscar} aria-label="Buscar ou ir para uma tela">
              <SearchIcon />
            </IconButton>
            <UsuarioMenu variante="compacto" />
          </Stack>
        </Toolbar>
      </AppBar>
      <BarraDeBaixo itens={itens} valor={valor} />
    </>
  );
}
