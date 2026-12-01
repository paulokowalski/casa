import { createContext, useContext } from 'react';

export const ComemoracaoContext = createContext<(mensagem: string) => void>(() => undefined);

export function useComemoracao() {
  return useContext(ComemoracaoContext);
}
