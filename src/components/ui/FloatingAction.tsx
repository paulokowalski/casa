import { useEffect, useRef, type ReactNode } from 'react';
import { Box, Fab } from '@mui/material';
import { Dica } from './Dica';
import { layout, shadow } from '../../styles/tokens';

interface FloatingActionProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  atalho?: string | null;
}

function podeUsarAtalho(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const alvo = e.target instanceof Element ? e.target : null;
  if (alvo?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')) return false;
  return !document.querySelector('[role="dialog"], [role="presentation"].MuiPopover-root');
}

export function FloatingAction({ label, icon, onClick, atalho = 'n' }: Readonly<FloatingActionProps>) {
  const acao = useRef(onClick);
  acao.current = onClick;

  useEffect(() => {
    if (!atalho) return;
    const tecla = atalho.toLowerCase();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === tecla && podeUsarAtalho(e)) {
        e.preventDefault();
        acao.current();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [atalho]);

  const dica = atalho ? `${label} (atalho: ${atalho.toUpperCase()})` : label;

  return (
    <>
      <Box aria-hidden sx={{ height: { xs: 64, sm: 72 }, flexShrink: 0 }} />
      <Dica title={dica} placement="left" describeChild>
        <Fab
          color="primary"
          variant="extended"
          aria-label={label}
          aria-keyshortcuts={atalho ? atalho.toUpperCase() : undefined}
          onClick={onClick}
          sx={{
            position: 'fixed',
            right: { xs: 16, sm: 24, md: 32 },
            bottom: {
              xs: `calc(${layout.bottomNavHeight + 16}px + env(safe-area-inset-bottom))`,
              sm: 24,
              md: 32,
            },
            zIndex: (t) => t.zIndex.appBar,
            height: 56,
            minWidth: 56,
            borderRadius: '16px',
            px: { xs: 0, sm: 2.75 },
            gap: 1.25,
            fontSize: '0.9375rem',
            fontWeight: 600,
            textTransform: 'none',
            boxShadow: shadow.lg,
            '& .rotulo': { display: { xs: 'none', sm: 'inline' } },
          }}
        >
          {icon}
          <span className="rotulo">{label}</span>
        </Fab>
      </Dica>
    </>
  );
}
