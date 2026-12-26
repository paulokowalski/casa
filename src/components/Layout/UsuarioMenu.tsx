import { useState, type ReactNode } from 'react';
import { Avatar, Box, Divider, IconButton, ListItemIcon, Menu, MenuItem, Typography, Stack } from '@mui/material';
import { Dica } from '../ui/Dica';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import BrightnessAutoOutlinedIcon from '@mui/icons-material/BrightnessAutoOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { useUsuario, useAuth } from '../../contexts/AuthContext';
import { TrocarSenha } from './TrocarSenha';
import { corDoIcone, palette } from '../../styles/tokens';
import { ESCOLHAS_TEMA, ROTULO_TEMA, escolhaAtual, escolherTema, type EscolhaTema } from '../../styles/escolhaTema';

const ICONE_TEMA: Record<EscolhaTema, ReactNode> = {
  claro: <LightModeOutlinedIcon fontSize="small" />,
  escuro: <DarkModeOutlinedIcon fontSize="small" />,
  sistema: <BrightnessAutoOutlinedIcon fontSize="small" />,
};

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

function AvatarUsuario({ nome, size = 36 }: Readonly<{ nome: string; size?: number }>) {
  return (
    <Avatar
      sx={{
        width: size,
        height: size,
        fontSize: '0.75rem',
        fontWeight: 600,
        bgcolor: corDoIcone.neutral,
        color: palette.white,
      }}
    >
      {iniciais(nome)}
    </Avatar>
  );
}

export function UsuarioMenu({ variante }: Readonly<{ variante: 'sidebar' | 'compacto' }>) {
  const usuario = useUsuario();
  const { sair } = useAuth();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const papel = usuario.isAdmin ? 'Administrador' : usuario.email;
  const tema = escolhaAtual();

  if (variante === 'sidebar') {
    return (
      <Stack
        direction="row"
        spacing={1.25}
        sx={{ alignItems: 'center', p: 1.5, borderRadius: '22px', bgcolor: 'background.paper' }}
      >
        <AvatarUsuario nome={usuario.nome} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography noWrap sx={{ fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.3 }}>
            {usuario.nome}
          </Typography>
          <Typography noWrap sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
            {papel}
          </Typography>
        </Box>
        <Dica title="Sair">
          <IconButton aria-label="Sair" onClick={sair} size="small">
            <LogoutRoundedIcon fontSize="small" />
          </IconButton>
        </Dica>
      </Stack>
    );
  }

  return (
    <>
      <Dica title={usuario.nome}>
        <IconButton
          aria-label={`Conta de ${usuario.nome}`}
          aria-haspopup="menu"
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ p: 0.5 }}
        >
          <AvatarUsuario nome={usuario.nome} />
        </IconButton>
      </Dica>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ px: 2, py: 1, maxWidth: 260 }}>
          <Typography sx={{ fontWeight: 600 }} noWrap>
            {usuario.nome}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {papel}
          </Typography>
        </Box>
        <Divider />
        <Typography component="p" variant="caption" sx={{ px: 2, pt: 1, pb: 0.5, display: 'block' }}>
          Tema
        </Typography>
        {ESCOLHAS_TEMA.map((e) => (
          <MenuItem
            key={e}
            role="menuitemradio"
            aria-checked={e === tema}
            selected={e === tema}
            onClick={() => {
              setAnchor(null);
              escolherTema(e);
            }}
          >
            <ListItemIcon>{ICONE_TEMA[e]}</ListItemIcon>
            <Box component="span" sx={{ flex: 1 }}>
              {ROTULO_TEMA[e]}
            </Box>
            {e === tema && <CheckRoundedIcon fontSize="small" sx={{ ml: 2, color: 'primary.main' }} />}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setTrocandoSenha(true);
          }}
        >
          <ListItemIcon>
            <LockOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Trocar minha senha
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            sair();
          }}
        >
          <ListItemIcon>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          Sair
        </MenuItem>
      </Menu>
      {trocandoSenha && <TrocarSenha onClose={() => setTrocandoSenha(false)} />}
    </>
  );
}
