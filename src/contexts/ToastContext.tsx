import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Portal, Snackbar } from '@mui/material';
import { layout } from '../styles/tokens';

type Severity = 'success' | 'error' | 'info' | 'warning';

/** Botão no aviso, como "Desfazer". */
export interface AcaoToast {
  rotulo: string;
  aoClicar: () => void;
  /**
   * O aviso fechou sem o clique no botão: acabou o tempo, a pessoa fechou no X ou outro aviso tomou o lugar.
   * É aqui (e não num timer à parte) que se confirma o que o botão desfaria: o botão some no mesmo instante.
   */
  aoFechar?: () => void;
}

/** Tempo que um aviso com botão fica na tela: dá tempo de ler e clicar. */
export const DURACAO_COM_ACAO_MS = 6000;

interface ToastContextValue {
  notify: (message: string, severity?: Severity, acao?: AcaoToast) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

interface Toast {
  message: string;
  severity: Severity;
  key: number;
  acao?: AcaoToast;
}

export function ToastProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [toast, setToast] = useState<Toast | null>(null);
  // o aviso na tela, para saber o que fechar sem depender do estado do último render
  const atual = useRef<Toast | null>(null);

  // avisos sem botão que chegaram com um "Desfazer" na tela: esperam ele fechar, para não encurtar o tempo dele
  const fila = useRef<Toast[]>([]);

  const mostrar = useCallback((t: Toast | null) => {
    atual.current = t;
    setToast(t);
  }, []);

  /** Tira o aviso `key` da tela; sem o clique no botão, avisa a ação de que ele fechou. Depois, o próximo da fila. */
  const fechar = useCallback(
    (key: number, clicou = false) => {
      const t = atual.current;
      if (t?.key !== key) return;
      mostrar(fila.current.shift() ?? null);
      if (clicou) t.acao?.aoClicar();
      else t.acao?.aoFechar?.();
    },
    [mostrar],
  );

  const notify = useCallback(
    (message: string, severity: Severity = 'success', acao?: AcaoToast) => {
      const novo = { message, severity, key: Date.now() + Math.random(), acao };
      const anterior = atual.current;
      if (anterior?.acao && !acao) {
        fila.current.push(novo);
        return;
      }
      // um aviso com botão no lugar de outro: o anterior fecha sem desfazer (a ação dele é confirmada)
      mostrar(novo);
      anterior?.acao?.aoFechar?.();
    },
    [mostrar],
  );

  // aviso com botão fecha pelo próprio timer: o do Snackbar pausa com o mouse em cima (e no celular o "hover" fica
  // preso onde foi o último toque), o que seguraria a ação para sempre
  useEffect(() => {
    if (!toast?.acao) return;
    const timer = window.setTimeout(() => fechar(toast.key), DURACAO_COM_ACAO_MS);
    return () => window.clearTimeout(timer);
  }, [toast, fechar]);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Portal>
        <Snackbar
          key={toast?.key}
          open={Boolean(toast)}
          autoHideDuration={toast?.acao ? null : 3500}
          onClose={(_e, reason) => toast && reason !== 'clickaway' && fechar(toast.key)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          sx={{
            bottom: {
              xs: `calc(${layout.bottomNavHeight + layout.fabHeight + 24}px + env(safe-area-inset-bottom))`,
              sm: 24,
            },
          }}
        >
          {toast ? (
            <Alert
              severity={toast.severity}
              variant="filled"
              onClose={() => fechar(toast.key)}
              sx={{ minWidth: 280, alignItems: 'center' }}
              action={
                toast.acao ? (
                  <Button color="inherit" size="small" onClick={() => fechar(toast.key, true)}>
                    {toast.acao.rotulo}
                  </Button>
                ) : undefined
              }
            >
              {toast.message}
            </Alert>
          ) : undefined}
        </Snackbar>
      </Portal>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast deve ser usado dentro de <ToastProvider>');
  return ctx;
}
