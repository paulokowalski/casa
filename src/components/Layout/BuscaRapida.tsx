import { useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Dialog,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { INICIO, type NavItem, type NavSection } from './navigation';

interface Opcao {
  item: NavItem;
  grupo: string;
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Lista de telas para ir direto a qualquer uma (Ctrl K no computador, lupa no celular). */
export function BuscaRapida({
  aberta,
  aoFechar,
  sections,
}: Readonly<{ aberta: boolean; aoFechar: () => void; sections: NavSection[] }>) {
  const navigate = useNavigate();
  const [busca, setBusca] = useState('');
  const [destaque, setDestaque] = useState(0);

  const opcoes: Opcao[] = useMemo(() => {
    const todas = [
      { item: INICIO, grupo: 'Visão geral' },
      ...sections.flatMap((s) => s.items.map((item) => ({ item, grupo: s.label }))),
    ];
    const termo = normalizar(busca.trim());
    if (!termo) return todas;
    return todas.filter((o) => normalizar(`${o.item.label} ${o.item.shortLabel} ${o.grupo}`).includes(termo));
  }, [sections, busca]);

  const fechar = () => {
    setBusca('');
    setDestaque(0);
    aoFechar();
  };

  const ir = (o: Opcao | undefined) => {
    if (!o) return;
    navigate(o.item.to);
    fechar();
  };

  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setDestaque((d) => Math.min(d + 1, opcoes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDestaque((d) => Math.max(d - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      ir(opcoes[destaque]);
    }
  };

  return (
    <Dialog
      open={aberta}
      onClose={fechar}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          'aria-label': 'Ir para uma tela',
          sx: { alignSelf: 'flex-start', mt: { xs: 2, sm: 10 }, mx: { xs: 1.5, sm: 4 } },
        },
      }}
    >
      <Box sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <TextField
          autoFocus
          fullWidth
          placeholder="Ir para…"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setDestaque(0);
          }}
          onKeyDown={teclas}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
            htmlInput: { 'aria-label': 'Buscar tela' },
          }}
        />
      </Box>
      {opcoes.length === 0 ? (
        <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
          Nenhuma tela encontrada.
        </Typography>
      ) : (
        <List sx={{ maxHeight: 420, overflow: 'auto', py: 0.5 }}>
          {opcoes.map((o, i) => (
            <ListItemButton
              key={o.item.to}
              selected={i === destaque}
              onClick={() => ir(o)}
              onMouseEnter={() => setDestaque(i)}
              sx={{ mx: 0.75, borderRadius: 2, minHeight: 48 }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{o.item.icon}</ListItemIcon>
              <ListItemText primary={o.item.label} />
              <Typography variant="caption" color="text.secondary">
                {o.grupo}
              </Typography>
            </ListItemButton>
          ))}
        </List>
      )}
    </Dialog>
  );
}
