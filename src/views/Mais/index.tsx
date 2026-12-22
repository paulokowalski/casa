import { Link } from 'react-router-dom';
import {
  Box,
  ButtonBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
  Stack,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useAuth } from '../../contexts/AuthContext';
import { navegacao } from '../../components/Layout/navigation';
import { UsuarioMenu } from '../../components/Layout/UsuarioMenu';
import { animacao, cascata, levantaAoPassar } from '../../styles/tokens';
import { IconeDeApp } from '../../components/ui/IconeDeApp';
import { Grade } from '../../components/ui/Grade';

function Titulo({ children }: Readonly<{ children: string }>) {
  return (
    <Typography
      component="h2"
      color="text.secondary"
      sx={{
        mx: 0.5,
        mb: 1,
        fontSize: '0.8125rem',
        fontWeight: 600,
      }}
    >
      {children}
    </Typography>
  );
}

export function MaisView() {
  const { isAdmin } = useAuth();
  const { sections } = navegacao(isAdmin);
  const telas = sections.filter((s) => !s.recolhida).flatMap((s) => s.items.map((item) => ({ item, cor: s.cor })));
  const recolhidas = sections.filter((s) => s.recolhida);

  return (
    <Stack spacing={3}>
      <Box component="section">
        <Titulo>Todas as telas</Titulo>
        <Grade colunas={3} sx={{ gap: 1.25 }}>
          {telas.map(({ item, cor }) => (
            <ButtonBase
              key={item.to}
              component={Link}
              to={item.to}
              sx={{
                animation: animacao.entrada,
                ...cascata(50),
                ...levantaAoPassar,
                height: 100,
                flexDirection: 'column',
                gap: 1,
                borderRadius: '22px',
                bgcolor: 'background.paper',
                color: 'text.primary',
                fontSize: '0.8125rem',
                fontWeight: 500,
                textAlign: 'center',
                px: 0.5,
              }}
            >
              <IconeDeApp cor={cor} tamanho={38}>
                {item.icon}
              </IconeDeApp>
              {item.shortLabel}
            </ButtonBase>
          ))}
        </Grade>
      </Box>

      {recolhidas.map((s) => (
        <Box component="section" key={s.id}>
          <Titulo>{s.label}</Titulo>
          <Paper variant="outlined" sx={{ borderRadius: '22px', border: 0, overflow: 'hidden' }}>
            <List disablePadding>
              {s.items.map((item, i) => (
                <ListItemButton
                  key={item.to}
                  component={Link}
                  to={item.to}
                  divider={i < s.items.length - 1}
                  sx={{ minHeight: 56 }}
                >
                  <ListItemIcon sx={{ minWidth: 42 }}>
                    <IconeDeApp cor={s.cor}>{item.icon}</IconeDeApp>
                  </ListItemIcon>
                  <ListItemText primary={item.label} />
                  <ChevronRightIcon sx={{ color: 'text.secondary' }} />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        </Box>
      ))}

      <Box component="section">
        <Titulo>Conta</Titulo>
        <UsuarioMenu variante="sidebar" />
      </Box>
    </Stack>
  );
}
