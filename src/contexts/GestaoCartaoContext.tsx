import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { comprasService, TODOS } from '../services/financas';
import { useSearchParams } from 'react-router-dom';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { comParametros } from '../utils/filtrosNaUrl';
import { useFiltrosCompra, type FiltrosSelecionados } from '../hooks/useFiltrosCompra';
import { calcularAnalise, type Analise } from '../lib/financas/analise';
import { idxParaRef, mesIdx } from '../lib/financas/parcelas';
import { agruparPorMes } from '../lib/financas/agruparPorMes';
import type { MesFuturo } from '../lib/financas/proximosMeses';
import type { CompraInput, CompraRegistro, Parcela } from '../types/financas';
import type { OrcamentoCartao } from '../types/contas';
import { orcamentoCartaoService } from '../services/contas';
import { api } from '../services/api';
import { API_URLS } from '../config/urls';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

type GestaoCartaoValue = ReturnType<typeof useFiltrosCompra> & {
  ultimaParcela: string;
  setUltimaParcela: (v: string) => void;
  filtrosAplicados: FiltrosSelecionados | null;
  loading: boolean;
  /** Mensagem quando as parcelas não puderam ser lidas: a tela mostra o aviso em vez de um mês zerado. */
  erro: string | null;
  recarregar: () => void;
  parcelasMes: Parcela[];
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

interface Consulta extends FiltrosSelecionados {
  ultimaParcela: string;
}

const GestaoCartaoContext = createContext<GestaoCartaoValue | null>(null);

const MESES_ANTERIORES = 3;
const MESES_SEGUINTES = 12;

const mesmoNome = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

export function GestaoCartaoProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [ultimaParcela, setUltimaParcela] = useState(TODOS);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [parcelasMes, setParcelasMes] = useState<Parcela[]>([]);
  const [filtradas, setFiltradas] = useState<Parcela[] | null>(null);
  const [parcelasAnteriores, setParcelasAnteriores] = useState<Parcela[][]>([]);
  const [registros, setRegistros] = useState<CompraRegistro[]>([]);
  const [orcamentoInfo, setOrcamentoInfo] = useState<OrcamentoCartao | null>(null);
  const [pessoasComId, setPessoasComId] = useState<{ id: number; nome: string }[]>([]);
  const { usuario, isAdmin } = useAuth();
  const { notify } = useToast();
  const [versao, setVersao] = useState(0);
  const [proximos, setProximos] = useState<MesFuturo[] | null>(null);

  const [params, setParams] = useSearchParams();
  const [daUrl] = useState(() => ({
    ano: params.get('ano') ?? undefined,
    mes: params.get('mes') ?? undefined,
    pessoa: params.get('pessoa') ?? undefined,
    cartao: params.get('cartao') ?? undefined,
  }));
  const filtros = useFiltrosCompra(daUrl);

  useEffect(() => {
    if (!consulta) return;
    const { ano, mes, pessoa, cartao } = consulta;
    setParams(
      (atuais) =>
        comParametros(atuais, {
          ano,
          mes: Number(mes),
          pessoa: isAdmin ? pessoa : null,
          cartao: cartao === TODOS ? null : cartao,
        }) ?? atuais,
      { replace: true },
    );
  }, [consulta, isAdmin, setParams]);

  useEffect(() => {
    if (!isAdmin) return;
    api
      .get<{ id: number; nome: string }[]>(API_URLS.PESSOAS)
      .then((r) => setPessoasComId(r.data))
      .catch(() => {
        setPessoasComId([]);
        notify('Não foi possível carregar as pessoas; o orçamento fica indisponível.', 'error');
      });
  }, [isAdmin, notify]);

  const pessoaIdDe = useCallback(
    (nome: string | undefined): number | null => {
      if (!nome || nome === TODOS) return null;
      if (!isAdmin) return usuario && mesmoNome(usuario.nome, nome) ? usuario.id : null;
      return pessoasComId.find((p) => mesmoNome(p.nome, nome))?.id ?? null;
    },
    [isAdmin, usuario, pessoasComId],
  );

  const pessoaIdConsulta = pessoaIdDe(consulta?.pessoa);

  useEffect(() => {
    setOrcamentoInfo(null);
    if (!consulta || pessoaIdConsulta === null) return;
    let ativo = true;
    orcamentoCartaoService
      .obter(Number(consulta.ano), Number(consulta.mes), pessoaIdConsulta)
      .then((o) => ativo && setOrcamentoInfo(o))
      .catch((e: unknown) => {
        if (ativo) notify(e instanceof Error ? e.message : 'Não foi possível carregar o orçamento.', 'error');
      });
    return () => {
      ativo = false;
    };
  }, [consulta, pessoaIdConsulta, notify]);

  useEffect(() => {
    if (!consulta) return;
    let ativo = true;
    const f = consulta;
    setLoading(true);
    setErro(null);
    setProximos(null);
    const idx = mesIdx({ ano: Number(f.ano), mes: Number(f.mes) });
    const filtrarUltima = f.ultimaParcela !== TODOS;
    // Uma chamada traz dos 3 meses anteriores aos 12 seguintes; os meses são separados aqui.
    Promise.all([
      comprasService.parcelasDoPeriodo(
        idxParaRef(idx - MESES_ANTERIORES),
        idxParaRef(idx + MESES_SEGUINTES),
        f.pessoa,
        f.cartao,
      ),
      comprasService.todas(f.pessoa, f.cartao),
      filtrarUltima
        ? comprasService.parcelasDoMes(f.ano, f.mes, f.pessoa, f.cartao, f.ultimaParcela)
        : Promise.resolve(null),
    ])
      .then(([periodo, todas, soUltima]) => {
        if (!ativo) return;
        const porMes = agruparPorMes(periodo);
        const doMes = (i: number) => porMes.get(i) ?? [];
        setParcelasMes(doMes(idx));
        setParcelasAnteriores(Array.from({ length: MESES_ANTERIORES }, (_, i) => doMes(idx - 1 - i)));
        setProximos(
          Array.from({ length: MESES_SEGUINTES }, (_, i) => ({ idx: idx + 1 + i, parcelas: doMes(idx + 1 + i) })),
        );
        setFiltradas(soUltima);
        setRegistros(todas);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : 'Não foi possível carregar o cartão.');
        setParcelasMes([]);
        setParcelasAnteriores([]);
        setFiltradas(null);
        setRegistros([]);
      })
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [consulta, versao]);

  // a consulta segue os filtros: assim que ficam completos (na abertura ou a cada troca), lê de novo
  const { ano, mes, pessoa, cartao } = filtros.selecionados;
  useEffect(() => {
    if (!filtros.completos || filtros.carregando) return;
    setConsulta((atual) =>
      atual &&
      atual.ano === ano &&
      atual.mes === mes &&
      atual.pessoa === pessoa &&
      atual.cartao === cartao &&
      atual.ultimaParcela === ultimaParcela
        ? atual
        : { ano, mes, pessoa, cartao, ultimaParcela },
    );
  }, [ano, mes, pessoa, cartao, ultimaParcela, filtros.completos, filtros.carregando]);

  const salvarOrcamento = useCallback(
    async (valor: number | null) => {
      if (!consulta || pessoaIdConsulta === null) return undefined;
      const r = await orcamentoCartaoService.salvar(
        Number(consulta.ano),
        Number(consulta.mes),
        pessoaIdConsulta,
        valor && valor > 0 ? valor : null,
      );
      setOrcamentoInfo(r);
      return r;
    },
    [consulta, pessoaIdConsulta],
  );

  const orcamento = orcamentoInfo?.valor ?? null;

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
    ultimaParcela,
    setUltimaParcela,
    filtrosAplicados,
    loading,
    erro,
    recarregar,
    parcelasMes,
    transacoes: filtradas ?? parcelasMes,
    analise,
    proximos,
    orcamento,
    orcamentoHerdado: Boolean(orcamentoInfo?.herdado),
    orcamentoDoCadastro: Boolean(orcamentoInfo?.doCadastro),
    orcamentoDisponivel: pessoaIdConsulta !== null,
    orcamentoSemCadastro:
      Boolean(consulta?.pessoa) &&
      consulta?.pessoa !== TODOS &&
      pessoaIdConsulta === null &&
      (!isAdmin || pessoasComId.length > 0),
    salvarOrcamento,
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
