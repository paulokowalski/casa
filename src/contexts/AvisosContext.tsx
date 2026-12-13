import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { useFinancasHome, type FinancasHome } from '../views/Home/useFinancasHome';
import { useAvisos } from '../views/Home/useAvisos';
import type { InsightDia } from '../views/Home/painel/tipos';

/** Relê os avisos de tempos em tempos, mesmo com a tela parada. */
export const INTERVALO_AVISOS_MS = 5 * 60_000;

interface AvisosValue {
  financas: FinancasHome;
  avisos: InsightDia[];
  carregando: boolean;
  recarregar: () => void;
}

const AvisosContext = createContext<AvisosValue | null>(null);

/** Uma leitura só dos avisos do sistema, dividida pelo sino do topo e pelo Início. */
export function AvisosProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  const financas = useFinancasHome(versao);
  const { avisos, carregando } = useAvisos(financas, versao);

  useEffect(() => {
    const id = window.setInterval(recarregar, INTERVALO_AVISOS_MS);
    return () => window.clearInterval(id);
  }, [recarregar]);
  useAoVoltar(recarregar);

  const valor = useMemo(
    () => ({ financas, avisos, carregando, recarregar }),
    [financas, avisos, carregando, recarregar],
  );
  return <AvisosContext.Provider value={valor}>{children}</AvisosContext.Provider>;
}

export function useAvisosDoSistema(): AvisosValue {
  const ctx = useContext(AvisosContext);
  if (!ctx) throw new Error('useAvisosDoSistema deve ser usado dentro de <AvisosProvider>');
  return ctx;
}
