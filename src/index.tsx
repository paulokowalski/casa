import '@fontsource-variable/inter/opsz.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import App from './App';
import { theme } from './styles/theme';
import { seguirOSistema } from './styles/escolhaTema';
import { surface } from './styles/tokens';
import { ToastProvider } from './contexts/ToastContext';

const container = document.getElementById('root');
if (!container) throw new Error('Elemento #root não encontrado');

// Barra do navegador do celular com a cor do fundo do tema escolhido; com "Sistema", acompanha o aparelho.
// As duas cores do index.html seguem o aparelho antes de carregar; depois valem a escolha do usuário.
document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', surface.background));
seguirOSistema();

// PWA: só em produção (no dev, o service worker atrapalharia o recarregamento)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service worker não registrado', e));
  });
}

createRoot(container).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>,
);
