import { useEffect, useRef } from 'react';
import { Box, Fab } from '@mui/material';
import { Dica } from './Dica';
import { layout, shadow } from '../../styles/tokens';
import { ATALHO_DA_ACAO, dicaDaAcao, type AcaoPrincipal } from './acaoPrincipal';

function podeUsarAtalho(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return false;
  const alvo = e.target instanceof Element ? e.target : null;
  if (alvo?.closest('input, textarea, select, [contenteditable="true"], [role="combobox"]')) return false;
  return !document.querySelector('[role="dialog"], [role="presentation"].MuiPopover-root');
}

export function FloatingAction({ label, icon, onClick }: Readonly<AcaoPrincipal>) {
  const acao = useRef(onClick);
  acao.current = onClick;

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key.toUpperCase() === ATALHO_DA_ACAO && podeUsarAtalho(e)) {
        e.preventDefault();
        acao.current();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  return (
    <>
      <Box aria-hidden sx={{ display: { sm: 'none' }, height: 64, flexShrink: 0 }} />
      <Dica title={dicaDaAcao(label)} placement="left" describeChild>
        <Fab
          color="primary"
          variant="extended"
          aria-label={label}
          aria-keyshortcuts={ATALHO_DA_ACAO}
          onClick={onClick}
          sx={{
            display: { sm: 'none' },
            position: 'fixed',
            right: 16,
            bottom: `calc(${layout.bottomNavHeight + 16}px + env(safe-area-inset-bottom))`,
            zIndex: (t) => t.zIndex.appBar,
            height: layout.fabHeight,
            minWidth: layout.fabHeight,
            borderRadius: 999,
            px: 0,
            boxShadow: shadow.lg,
          }}
        >
          {icon}
        </Fab>
      </Dica>
    </>
  );
}
