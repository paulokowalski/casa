import { Box, IconButton, Stack } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { layout } from '../../styles/tokens';
import { Dica } from '../ui/Dica';
import { Logo } from './Menu';
import { UsuarioMenu } from './UsuarioMenu';
import { Sino } from './Sino';

/** Barra do topo do computador: botão do menu, marca, alertas e a conta. */
export function Topo({ recolhido, aoAlternarMenu }: Readonly<{ recolhido: boolean; aoAlternarMenu?: () => void }>) {
  const rotulo = recolhido ? 'Abrir o menu' : 'Recolher o menu';
  return (
    <Stack
      component="header"
      direction="row"
      spacing={1}
      sx={{
        position: 'fixed',
        inset: '0 0 auto 0',
        height: layout.topBarHeight,
        px: 2,
        alignItems: 'center',
        bgcolor: 'background.default',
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
      <Box sx={{ flexShrink: 0, pl: aoAlternarMenu ? 0 : 1, pr: 2 }}>
        <Logo compact={!aoAlternarMenu} />
      </Box>
      <Box sx={{ ml: 'auto !important', pl: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Sino />
        <UsuarioMenu variante="compacto" />
      </Box>
    </Stack>
  );
}
