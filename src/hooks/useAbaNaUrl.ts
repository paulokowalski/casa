import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Aba da tela guardada no endereço (?aba=...): recarregar, voltar ao app ou um favorito abrem na mesma aba. */
export function useAbaNaUrl<T extends string>(abas: readonly T[], padrao: T): [T, (aba: T) => void] {
  const [params, setParams] = useSearchParams();
  const atual = abas.find((a) => a === params.get('aba')) ?? padrao;
  const ir = useCallback(
    (aba: T) =>
      setParams(
        (p) => {
          if (aba === padrao) p.delete('aba');
          else p.set('aba', aba);
          return p;
        },
        { replace: true },
      ),
    [padrao, setParams],
  );
  return [atual, ir];
}
