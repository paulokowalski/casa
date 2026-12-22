import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
  Stack,
} from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { useAuth } from '../../contexts/AuthContext';
import { emailLembrado } from '../../services/sessao';
import { Tijolo } from '../../components/ui/Tijolo';
import { ceuDeNoite, palette } from '../../styles/tokens';
import { Grade } from '../../components/ui/Grade';
import { mensagemDoErro } from '../../utils/erros';

const DESTAQUES = [
  'Cartão, contas e renda separados por pessoa',
  'Energia solar compartilhada com a casa',
  'A sessão expira sozinha depois de algumas horas',
];

export function LoginView() {
  const { usuario, aviso, entrar } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState(() => emailLembrado.ler());
  const [lembrar, setLembrar] = useState(true);
  const [emailVeioSalvo] = useState(() => emailLembrado.ler() !== '');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const destino = (location.state as { de?: string } | null)?.de ?? '/';
  if (usuario) return <Navigate to={destino} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Informe o e-mail e a senha.');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await entrar(email, senha);
      if (lembrar) emailLembrado.salvar(email);
      else emailLembrado.esquecer();
    } catch (error) {
      setErro(mensagemDoErro(error, 'Não foi possível entrar.'));
      setSenha('');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Grade colunas={{ xs: 1, md: 2 }} sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Stack
        spacing={3}
        sx={{
          background: ceuDeNoite,
          color: palette.sidebar.text,
          px: { xs: 3, md: 6 },
          py: { xs: 3, md: 6 },
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Tijolo tamanho={40} decorativo />
          <Typography sx={{ fontWeight: 700, color: palette.sidebar.textActive }}>Kowalski House</Typography>
        </Stack>

        <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', gap: 3, maxWidth: 420 }}>
          <Typography
            component="p"
            sx={{
              color: palette.sidebar.textActive,
              fontSize: '2.5rem',
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: '-0.028em',
            }}
          >
            Suas finanças da casa, só para você.
          </Typography>
          <Stack component="ul" spacing={1.25} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {DESTAQUES.map((d) => (
              <Stack component="li" key={d} direction="row" spacing={1.25} sx={{ color: palette.sidebar.textMuted }}>
                <CheckRoundedIcon sx={{ fontSize: 18, mt: '2px', color: palette.sidebar.accent }} />
                {d}
              </Stack>
            ))}
          </Stack>
        </Box>
        <Box sx={{ display: { xs: 'none', md: 'block' } }} />
      </Stack>

      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'center', px: 3, py: { xs: 4, md: 6 } }}>
        <Stack component="form" noValidate onSubmit={enviar} spacing={2.5} sx={{ width: '100%', maxWidth: 380 }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Tijolo humor={erro ? 'preocupado' : enviando ? 'pensando' : 'feliz'} tamanho={72} decorativo />
            <Box>
              <Typography component="h1" variant="h3">
                Entrar
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Use o e-mail cadastrado em Pessoas.
              </Typography>
            </Box>
          </Stack>

          {(erro || aviso) && (
            <Alert severity={erro ? 'error' : 'info'} role="alert">
              {erro ?? aviso}
            </Alert>
          )}

          <TextField
            id="login-email"
            label="E-mail"
            type="email"
            autoComplete="username"
            autoFocus={!emailVeioSalvo}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
          />
          <TextField
            id="login-senha"
            label="Senha"
            type={mostrarSenha ? 'text' : 'password'}
            autoComplete="current-password"
            autoFocus={emailVeioSalvo}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            fullWidth
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                      onClick={() => setMostrarSenha((v) => !v)}
                      edge="end"
                    >
                      {mostrarSenha ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <FormControlLabel
            control={<Checkbox checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />}
            label="Lembrar meu e-mail neste aparelho"
            sx={{ mt: -1 }}
          />

          <Button type="submit" variant="contained" size="large" disabled={enviando}>
            {enviando ? <CircularProgress size={22} color="inherit" aria-label="Entrando" /> : 'Entrar'}
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
            Esqueceu a senha? Peça ao administrador para definir uma nova.
          </Typography>
        </Stack>
      </Stack>
    </Grade>
  );
}
