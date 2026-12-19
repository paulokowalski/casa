import { useRef, type TouchEvent as EventoToque } from 'react';
import { direcaoDoArraste, type PontoDoToque } from './telaDaAgenda';

export function useArrasteParaAndar(andar: (passos: 1 | -1) => void) {
  const toque = useRef<PontoDoToque | null>(null);
  const aoTocar = (e: EventoToque) => {
    const t = e.touches[0];
    toque.current = { x: t.clientX, y: t.clientY };
  };
  const aoSoltar = (e: EventoToque) => {
    const inicio = toque.current;
    toque.current = null;
    if (!inicio) return;
    const t = e.changedTouches[0];
    const direcao = direcaoDoArraste(inicio, { x: t.clientX, y: t.clientY });
    if (direcao) andar(direcao);
  };
  return { onTouchStart: aoTocar, onTouchEnd: aoSoltar };
}
