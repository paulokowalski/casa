import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { useFinancasHome, type FinancasHome } from '../hooks/useFinancasHome';
import { useAvisos } from '../hooks/useAvisos';
import type { Marcadas, Pendencia } from '../lib/financas/pendencias';
import { marcarPendencia } from '../services/pendencias';
import type { InsightDia } from '../types/avisos';
import { mensagemDoErro } from '../utils/erros';
import { useToast } from './ToastContext';

/** Relê os avisos de tempos em tempos, mesmo com a tela parada. */
export const INTERVALO_AVISOS_MS = 5 * 60_000;

const INTERVALO_ENTRE_TOQUES_MS = 600;

interface AvisosValue {
  financas: FinancasHome;
  avisos: InsightDia[];
  carregando: boolean;
  recarregar: () => void;
  recarregarFinancas: () => number;
  versaoFinancas: number;
  versaoDosPagamentos: number;
  pagamentoMudou: () => number;
  marcarComoPaga: (p: Pendencia) => Promise<void>;
}

const AvisosContext = createContext<AvisosValue | null>(null);

const semA = (marcadas: Marcadas, chave: string): Marcadas =>
  Object.fromEntries(Object.entries(marcadas).filter(([marcada]) => marcada !== chave));

/** Uma leitura só dos avisos do sistema, dividida pelo sino do topo e pelo Início. */
export function AvisosProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { notify } = useToast();
  const [versao, setVersao] = useState(0);
  const [versaoFinancas, setVersaoFinancas] = useState(0);
  const [versaoDosPagamentos, setVersaoDosPagamentos] = useState(0);
  const [marcadas, setMarcadas] = useState<Marcadas>({});
  const ultimaVersaoFinancas = useRef(0);
  const ultimoToque = useRef(-INTERVALO_ENTRE_TOQUES_MS);

  const recarregarFinancas = useCallback(() => {
    ultimaVersaoFinancas.current += 1;
    setVersaoFinancas(ultimaVersaoFinancas.current);
    return ultimaVersaoFinancas.current;
  }, []);
  const recarregar = useCallback(() => {
    setVersao((v) => v + 1);
    recarregarFinancas();
  }, [recarregarFinancas]);
  const pagamentoMudou = useCallback(() => {
    setVersaoDosPagamentos((v) => v + 1);
    return recarregarFinancas();
  }, [recarregarFinancas]);

  const desfazer = useCallback(
    async (p: Pendencia) => {
      try {
        await marcarPendencia(p, false);
        setMarcadas((atuais) => semA(atuais, p.chave));
        pagamentoMudou();
      } catch (e) {
        notify(mensagemDoErro(e, 'Não foi possível desfazer.'), 'error');
      }
    },
    [notify, pagamentoMudou],
  );

  const marcarComoPaga = useCallback(
    async (p: Pendencia) => {
      const toque = performance.now();
      if (toque - ultimoToque.current < INTERVALO_ENTRE_TOQUES_MS) return;
      ultimoToque.current = toque;
      setMarcadas((atuais) => ({ ...atuais, [p.chave]: null }));
      try {
        await marcarPendencia(p, true);
        const cargaComOPagamento = pagamentoMudou();
        setMarcadas((atuais) => ({ ...atuais, [p.chave]: cargaComOPagamento }));
        notify(`${p.descricao} marcada como paga.`, 'success', {
          rotulo: 'Desfazer',
          aoClicar: () => void desfazer(p),
        });
      } catch (e) {
        setMarcadas((atuais) => semA(atuais, p.chave));
        notify(mensagemDoErro(e, 'Erro ao marcar como paga.'), 'error');
      }
    },
    [notify, pagamentoMudou, desfazer],
  );

  const financas = useFinancasHome(versaoFinancas, marcadas);
  const { avisos, carregando } = useAvisos(financas, versao);

  useEffect(() => {
    const id = window.setInterval(recarregar, INTERVALO_AVISOS_MS);
    return () => window.clearInterval(id);
  }, [recarregar]);
  useAoVoltar(recarregar);

  const valor = useMemo(
    () => ({
      financas,
      avisos,
      carregando,
      recarregar,
      recarregarFinancas,
      versaoFinancas,
      versaoDosPagamentos,
      pagamentoMudou,
      marcarComoPaga,
    }),
    [
      financas,
      avisos,
      carregando,
      recarregar,
      recarregarFinancas,
      versaoFinancas,
      versaoDosPagamentos,
      pagamentoMudou,
      marcarComoPaga,
    ],
  );
  return <AvisosContext.Provider value={valor}>{children}</AvisosContext.Provider>;
}

export function useAvisosDoSistema(): AvisosValue {
  const ctx = useContext(AvisosContext);
  if (!ctx) throw new Error('useAvisosDoSistema deve ser usado dentro de <AvisosProvider>');
  return ctx;
}
