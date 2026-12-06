import { useEffect, useRef } from 'react';

export const AUSENCIA_MINIMA_MS = 2 * 60_000;

/**
 * Roda {@code fn} quando a pessoa volta para o app (aba ou PWA de novo visível) depois de ficar fora por pelo menos
 * {@code ausenciaMinimaMs}: os números da tela não ficam parados no que era quando ela saiu.
 */
export function useAoVoltar(fn: () => void, ausenciaMinimaMs = AUSENCIA_MINIMA_MS) {
  const atual = useRef(fn);
  useEffect(() => {
    atual.current = fn;
  });
  useEffect(() => {
    let saiuEm: number | null = document.hidden ? Date.now() : null;
    const aoMudar = () => {
      if (document.hidden) {
        saiuEm = Date.now();
        return;
      }
      if (saiuEm !== null && Date.now() - saiuEm >= ausenciaMinimaMs) atual.current();
      saiuEm = null;
    };
    document.addEventListener('visibilitychange', aoMudar);
    return () => document.removeEventListener('visibilitychange', aoMudar);
  }, [ausenciaMinimaMs]);
}
