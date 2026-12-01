import { Link } from 'react-router-dom';
import { Box, ButtonBase, List, ListItemButton, ListItemIcon, ListItemText, Paper, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useAuth } from '../../contexts/AuthContext';
import { navegacao } from '../../components/Layout/navigation';
import { UsuarioMenu } from '../../components/Layout/UsuarioMenu';
import { animacao, cascata, levantaAoPassar } from '../../styles/tokens';

function Titulo({ children }: Readonly<{ children: string }>) {
  return (
    <Typography
      component="h2"
      sx={{
        mx: 0.5,
        mb: 1,
        fontSize: '0.6875rem',
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'text.secondary',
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

  const abrirBusca = () =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <ButtonBase
        onClick={abrirBusca}
        sx={{
          height: 48,
          px: 1.75,
          gap: 1,
          justifyContent: 'flex-start',
          borderRadius: 3,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          color: 'text.secondary',
          fontSize: '0.9375rem',
        }}
      >
        <SearchIcon fontSize="small" />
        Ir para…
      </ButtonBase>

      <Box component="section">
        <Titulo>Todas as telas</Titulo>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.25 }}>
          {telas.map(({ item, cor }) => (
            <ButtonBase
              key={item.to}
              component={Link}
              to={item.to}
              sx={{
                animation: animacao.entrada,
                ...cascata(50),
                ...levantaAoPassar,
                height: 88,
                flexDirection: 'column',
                gap: 1,
                borderRadius: 4,
                border: 1,
                borderColor: 'divider',
                bgcolor: 'background.paper',
                color: 'text.primary',
                fontSize: '0.8125rem',
                fontWeight: 500,
                textAlign: 'center',
                px: 0.5,
                '& svg': { fontSize: 24, color: cor },
              }}
            >
              {item.icon}
              {item.shortLabel}
            </ButtonBase>
          ))}
        </Box>
      </Box>

      {recolhidas.map((s) => (
        <Box component="section" key={s.id}>
          <Titulo>{s.label}</Titulo>
          <Paper variant="outlined" sx={{ borderRadius: 4, overflow: 'hidden' }}>
            <List disablePadding>
              {s.items.map((item, i) => (
                <ListItemButton
                  key={item.to}
                  component={Link}
                  to={item.to}
                  divider={i < s.items.length - 1}
                  sx={{ minHeight: 56 }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: s.cor }}>{item.icon}</ListItemIcon>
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
    </Box>
  );
}
