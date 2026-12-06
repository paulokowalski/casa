import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import { animacao, corDoAssunto, layout, shadow, surface } from '../../styles/tokens';
import { Tijolo } from './Tijolo';
import { ComemoracaoContext } from './useComemoracao';

const DURACAO_MS = 2600;
const CORES = [corDoAssunto.familia, corDoAssunto.casa, corDoAssunto.financas, corDoAssunto.admin, corDoAssunto.inicio];
const PECAS = Array.from({ length: 14 }, (_, i) => {
  const angulo = (i / 14) * Math.PI * 2;
  const raio = 70 + (i % 3) * 22;
  return {
    dx: `${Math.round(Math.cos(angulo) * raio)}px`,
    dy: `${Math.round(Math.sin(angulo) * raio - 30)}px`,
    giro: `${180 + i * 40}deg`,
    cor: CORES[i % CORES.length],
    atraso: `${(i % 4) * 40}ms`,
  };
});

export function ComemoracaoProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [mensagem, setMensagem] = useState<{ texto: string; id: number } | null>(null);
  const comemorar = useCallback((texto: string) => setMensagem({ texto, id: Date.now() }), []);

  useEffect(() => {
    if (!mensagem) return;
    const t = setTimeout(() => setMensagem(null), DURACAO_MS);
    return () => clearTimeout(t);
  }, [mensagem]);

  return (
    <ComemoracaoContext.Provider value={comemorar}>
      {children}
      <Box
        role="status"
        aria-live="polite"
        sx={{
          position: 'fixed',
          left: '50%',
          bottom: { xs: layout.bottomNavHeight + 40, sm: 32 },
          transform: 'translateX(-50%)',
          zIndex: (t) => t.zIndex.snackbar,
          pointerEvents: 'none',
        }}
      >
        {mensagem && (
          <Stack
            key={mensagem.id}
            direction="row"
            spacing={1.5}
            sx={{
              position: 'relative',
              alignItems: 'center',
              pl: 1,
              pr: 2.5,
              py: 1,
              borderRadius: 999,
              bgcolor: surface.paper,
              border: `1px solid ${surface.borderStrong}`,
              boxShadow: shadow.lg,
              animation: animacao.entrada,
            }}
          >
            {PECAS.map((p) => (
              <Box
                key={p.dx + p.dy}
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  left: 32,
                  top: '50%',
                  width: 8,
                  height: 8,
                  borderRadius: '2px',
                  bgcolor: p.cor,
                  '--dx': p.dx,
                  '--dy': p.dy,
                  '--giro': p.giro,
                  opacity: 0,
                  animation: `casa-confete 1.4s cubic-bezier(.2,.7,.4,1) ${p.atraso} both`,
                }}
              />
            ))}
            <Tijolo humor="comemorando" tamanho={48} decorativo />
            <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{mensagem.texto}</Typography>
          </Stack>
        )}
      </Box>
    </ComemoracaoContext.Provider>
  );
}
