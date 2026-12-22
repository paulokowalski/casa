import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { comprasService, TODOS } from '../services/financas';
import { useParcelasDoCartao } from '../hooks/useParcelasDoCartao';
import { useConsultaNaUrl } from '../hooks/useConsultaNaUrl';
import { useParametrosDaUrl } from '../hooks/useParametrosDaUrl';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { useFiltrosCompra, type FiltrosSelecionados } from '../hooks/useFiltrosCompra';
import { calcularAnalise, type Analise } from '../lib/financas/analise';
import { mesmaConsulta, type ConsultaCartao } from '../lib/financas/consultaCartao';
import type { MesFuturo } from '../lib/financas/proximosMeses';
import type { CompraInput, CompraRegistro, Parcela } from '../types/financas';
import type { OrcamentoCartao } from '../types/contas';
import { useOrcamentoCartao } from '../hooks/useOrcamentoCartao';
import { useAuth } from './AuthContext';

type GestaoCartaoValue = ReturnType<typeof useFiltrosCompra> & {
  ultimaParcela: string;
  setUltimaParcela: (v: string) => void;
  filtrosAplicados: FiltrosSelecionados | null;
  loading: boolean;
  /** Mensagem quando as parcelas não puderam ser lidas: a tela mostra o aviso em vez de um mês zerado. */
  erro: string | null;
  recarregar: () => void;
  parcelasMes: Parcela[];
  registros: CompraRegistro[];
  transacoes: Parcela[];
  analise: Analise | null;
  proximos: MesFuturo[] | null;
  orcamento: number | null;
  /** O orçamento vem de um mês anterior. */
  orcamentoHerdado: boolean;
  /** O mês não tem valor próprio: vale o orçamento do cadastro da pessoa. */
  orcamentoDoCadastro: boolean;
  /** Sem uma pessoa só (ex.: Todos), não há orçamento para mostrar nem salvar. */
  orcamentoDisponivel: boolean;
  /** Uma pessoa foi escolhida, mas não foi achada no cadastro: não há como guardar o orçamento dela. */
  orcamentoSemCadastro: boolean;
  salvarOrcamento: (valor: number | null) => Promise<OrcamentoCartao | undefined>;
  salvarCompra: (dados: CompraInput, id?: string) => Promise<void>;
  excluirCompra: (id: string) => Promise<void>;
};

const GestaoCartaoContext = createContext<GestaoCartaoValue | null>(null);

export function GestaoCartaoProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [consulta, setConsulta] = useState<ConsultaCartao | null>(null);
  const [ultimaParcela, setUltimaParcela] = useState(TODOS);
  const { isAdmin } = useAuth();
  const [versao, setVersao] = useState(0);
  const { loading, erro, parcelasMes, filtradas, parcelasAnteriores, registros, proximos } = useParcelasDoCartao(
    consulta,
    versao,
  );
  const orcamentoDaConsulta = useOrcamentoCartao(consulta);
  const { orcamento } = orcamentoDaConsulta;

  const [params, trocar] = useParametrosDaUrl();
  const [daUrl] = useState(() => ({
    ano: params.get('ano') ?? undefined,
    mes: params.get('mes') ?? undefined,
    pessoa: params.get('pessoa') ?? undefined,
    cartao: params.get('cartao') ?? undefined,
  }));
  const filtros = useFiltrosCompra(daUrl);

  useConsultaNaUrl(consulta, isAdmin, trocar);

  // a consulta segue os filtros: assim que ficam completos (na abertura ou a cada troca), lê de novo
  const { ano, mes, pessoa, cartao } = filtros.selecionados;
  useEffect(() => {
    if (!filtros.completos || filtros.carregando) return;
    const nova = { ano, mes, pessoa, cartao, ultimaParcela };
    setConsulta((atual) => (mesmaConsulta(atual, nova) ? atual : nova));
  }, [ano, mes, pessoa, cartao, ultimaParcela, filtros.completos, filtros.carregando]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  useAoVoltar(recarregar);

  const salvarCompra = useCallback(
    async (dados: CompraInput, id?: string) => {
      if (id) await comprasService.editar(id, dados);
      else await comprasService.criar(dados);
      recarregar();
    },
    [recarregar],
  );

  const excluirCompra = useCallback(
    async (id: string) => {
      await comprasService.excluir(id);
      recarregar();
    },
    [recarregar],
  );

  const filtrosAplicados = useMemo<FiltrosSelecionados | null>(
    () =>
      consulta ? { ano: consulta.ano, mes: consulta.mes, pessoa: consulta.pessoa, cartao: consulta.cartao } : null,
    [consulta],
  );

  const analise = useMemo<Analise | null>(() => {
    if (!filtrosAplicados) return null;
    return calcularAnalise({
      ref: { ano: Number(filtrosAplicados.ano), mes: Number(filtrosAplicados.mes) },
      parcelasMes,
      parcelasAnteriores,
      registros,
      orcamento,
      hoje: new Date(),
    });
  }, [filtrosAplicados, parcelasMes, parcelasAnteriores, registros, orcamento]);

  const value: GestaoCartaoValue = {
    ...filtros,
    ...orcamentoDaConsulta,
    ultimaParcela,
    setUltimaParcela,
    filtrosAplicados,
    loading,
    erro,
    recarregar,
    parcelasMes,
    registros,
    transacoes: filtradas ?? parcelasMes,
    analise,
    proximos,
    salvarCompra,
    excluirCompra,
  };

  return <GestaoCartaoContext.Provider value={value}>{children}</GestaoCartaoContext.Provider>;
}

export function useGestaoCartao(): GestaoCartaoValue {
  const ctx = useContext(GestaoCartaoContext);
  if (!ctx) throw new Error('useGestaoCartao deve ser usado dentro de <GestaoCartaoProvider>');
  return ctx;
}
