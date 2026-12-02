import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ehErroDeVersaoAntiga, recarregarParaVersaoNova, registrarErroDaTela } from '../services/errosTela';

interface State {
  hasError: boolean;
  mensagem?: string;
  /** Erro de versão antiga e a página vai recarregar (false: já recarregou há pouco e não tenta de novo). */
  recarregando?: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, mensagem: error instanceof Error ? `${error.name}: ${error.message}` : String(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro não tratado na interface:', error, info.componentStack);
    registrarErroDaTela(error, info.componentStack);
    if (ehErroDeVersaoAntiga(error)) this.setState({ recarregando: recarregarParaVersaoNova() });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    if (ehErroDeVersaoAntiga(this.state.mensagem) && this.state.recarregando !== false) {
      return (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h5" component="h1" gutterBottom>
            Saiu uma versão nova do sistema
          </Typography>
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>Atualizando a página…</Typography>
          <Button variant="contained" onClick={() => window.location.reload()}>
            Recarregar agora
          </Button>
        </Box>
      );
    }
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h3" component="h1" gutterBottom>
          {ehErroDeVersaoAntiga(this.state.mensagem)
            ? 'Não foi possível abrir a versão nova'
            : 'Ocorreu um erro inesperado'}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mb: 2 }}>
          {ehErroDeVersaoAntiga(this.state.mensagem)
            ? 'A página já foi recarregada e a tela continua faltando. Tente recarregar daqui a pouco.'
            : 'Tente recarregar a página.'}
        </Typography>
        {this.state.mensagem && (
          <Typography
            component="pre"
            sx={{
              color: 'text.secondary',
              fontSize: '0.75rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              mb: 2,
            }}
          >
            {this.state.mensagem}
          </Typography>
        )}
        <Button variant="contained" onClick={() => window.location.reload()}>
          Recarregar
        </Button>
      </Box>
    );
  }
}
