import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export type TrocarParametros = (mudar: (atuais: URLSearchParams) => URLSearchParams | null) => void;

export function useParametrosDaUrl(): [URLSearchParams, TrocarParametros] {
  const [params, setParams] = useSearchParams();
  const trocar = useCallback<TrocarParametros>(
    (mudar) => {
      const novos = mudar(new URLSearchParams(window.location.search));
      if (novos) setParams(novos, { replace: true });
    },
    [setParams],
  );
  return [params, trocar];
}
