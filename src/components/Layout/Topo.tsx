import { Box, IconButton, Stack } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { layout, vidroDoTopo } from '../../styles/tokens';
import { Dica } from '../ui/Dica';
import { UsuarioMenu } from './UsuarioMenu';
import { Sino } from './Sino';

interface TopoProps {
  recolhido: boolean;
  larguraDoMenu: number;
  aoAlternarMenu?: () => void;
}

export function Topo({ recolhido, larguraDoMenu, aoAlternarMenu }: Readonly<TopoProps>) {
  const rotulo = recolhido ? 'Abrir o menu' : 'Recolher o menu';
  return (
    <Stack
      component="header"
      direction="row"
      spacing={1}
      sx={{
        position: 'fixed',
        inset: `0 0 auto ${larguraDoMenu}px`,
        height: layout.topBarHeight,
        px: 2,
        alignItems: 'center',
        ...vidroDoTopo,
        zIndex: (t) => t.zIndex.appBar,
      }}
    >
      {aoAlternarMenu && (
        <Dica title={rotulo}>
          <IconButton onClick={aoAlternarMenu} aria-label={rotulo} aria-expanded={!recolhido}>
            <MenuIcon />
          </IconButton>
        </Dica>
      )}
      <Box sx={{ ml: 'auto !important', pl: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Sino />
        <UsuarioMenu variante="compacto" />
      </Box>
    </Stack>
  );
}
