import { useCallback } from 'react';
import { comParametros } from '../utils/filtrosNaUrl';
import { useParametrosDaUrl } from './useParametrosDaUrl';

/** Aba da tela guardada no endereço (?aba=...): recarregar, voltar ao app ou um favorito abrem na mesma aba. */
export function useAbaNaUrl<T extends string>(abas: readonly T[], padrao: T): [T, (aba: T) => void] {
  const [params, trocar] = useParametrosDaUrl();
  const atual = abas.find((a) => a === params.get('aba')) ?? padrao;
  const ir = useCallback(
    (aba: T) => trocar((atuais) => comParametros(atuais, { aba: aba === padrao ? null : aba })),
    [padrao, trocar],
  );
  return [atual, ir];
}
