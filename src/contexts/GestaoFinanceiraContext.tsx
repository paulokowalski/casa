import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePessoa, type Pessoa } from './PessoaContext';
import { useUsuario } from './AuthContext';
import { comprasService, filtrosService } from '../services/financas';
import { contasService, faturaService, rendaService } from '../services/contas';
import { calcularVisao, type VisaoMensal } from '../lib/financas/visaoMensal';
import { calcularFuturo, type Futuro } from '../lib/financas/futuro';
import type { MesFuturo } from '../lib/financas/proximosMeses';
import { idxParaRef, mesIdx } from '../lib/financas/parcelas';
import { agruparPorMes } from '../lib/financas/agruparPorMes';
import type {
  AntecipacaoInput,
  Competencia,
  Conta,
  ContaInput,
  Lancamento,
  LancamentoInput,
  Renda,
} from '../types/contas';
import type { Item } from '../types/financas';
import { mesPadrao } from '../utils/mesPadrao';
import { anoMesDaUrl, comParametros } from '../utils/filtrosNaUrl';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { useSearchParams } from 'react-router-dom';
import { carregarDadosDoMes, competenciaDe, type DadosDoMes } from '../lib/financas/dadosDoMes';

type Dados = DadosDoMes;

type GestaoFinanceiraValue = {
  ano: number;
  mes: number;
  pessoa: Pessoa | null;
  pessoas: Pessoa[];
  anos: number[];
  categorias: Item[];
  setAno: (ano: number) => void;
  setMes: (mes: number) => void;
  setPessoaId: (id: number) => void;
  competencia: Competencia;
  loading: boolean;
  erro: string | null;
  carregandoPessoas: boolean;
  erroPessoas: string | null;
  recarregar: () => void;
  recarregarPessoas: () => void;
  visao: VisaoMensal | null;
  futuro: Futuro | null;
  futuroIndisponivel: boolean;
  contas: Conta[];
  renda: number | null;
  rendaHerdada: boolean;
  rendaDoCadastro: boolean;
  salvarRenda: (valor: number | null) => Promise<Renda | undefined>;
  salvarConta: (dados: ContaInput, id?: string) => Promise<void>;
  excluirConta: (id: string, encerrarAPartirDoMes: boolean) => Promise<void>;
  atualizarLancamento: (id: string, dados: LancamentoInput) => Promise<void>;
  marcarFatura: (paga: boolean) => Promise<void>;
  anteciparParcelas: (contaId: string, dados: AntecipacaoInput) => Promise<void>;
  desfazerAntecipacao: (contaId: string) => Promise<void>;
};

const GestaoFinanceiraContext = createContext<GestaoFinanceiraValue | null>(null);

const comp = competenciaDe;

export function GestaoFinanceiraProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { pessoas: todas, loading: carregandoPessoas, erro: erroPessoas, carregarPessoas } = usePessoa();
  const { id: usuarioId, isAdmin } = useUsuario();
  const pessoas = useMemo(
    () => (isAdmin ? todas : todas.filter((p) => p.id === usuarioId)),
    [todas, isAdmin, usuarioId],
  );
  const hoje = new Date();
  const [params, setParams] = useSearchParams();
  const [ano, setAno] = useState(() => (anoMesDaUrl(params) ?? mesPadrao(hoje)).ano);
  const [mes, setMes] = useState(() => (anoMesDaUrl(params) ?? mesPadrao(hoje)).mes);
  const [pessoaId, setPessoaId] = useState<number | null>(() => Number(params.get('pessoa')) || usuarioId);
  const [anosCompra, setAnosCompra] = useState<number[]>([]);
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [dadosBrutos, setDados] = useState<Dados | null>(null);
  const [dadosDe, setDadosDe] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  const [futuroFalhouEm, setFuturoFalhouEm] = useState<string | null>(null);
  const [futuroBruto, setFuturoBruto] = useState<{
    chave: string;
    lancamentos: Lancamento[];
    cartao: MesFuturo[];
  } | null>(null);

  const pessoa = pessoas.find((p) => p.id === pessoaId) ?? null;
  const competencia = comp(ano, mes);
  const chave = pessoa ? `${pessoa.id}|${ano}|${mes}` : null;
  // Só vale o que foi lido para a pessoa e o mês da tela: na troca, a tela espera em vez de misturar meses.
  const dados = dadosDe !== null && dadosDe === chave ? dadosBrutos : null;

  useEffect(() => {
    filtrosService
      .anos()
      .catch(() => [])
      .then((itens) => setAnosCompra(itens.map((i) => Number(i.codigo)).filter(Boolean)));
    filtrosService
      .categorias()
      .catch(() => [])
      .then(setCategorias);
  }, []);

  useEffect(() => {
    if (pessoas.length > 0 && !pessoas.some((p) => p.id === pessoaId)) setPessoaId(pessoas[0].id);
  }, [pessoas, pessoaId]);

  useEffect(() => {
    setParams((atuais) => comParametros(atuais, { ano, mes, pessoa: isAdmin ? pessoaId : null }) ?? atuais, {
      replace: true,
    });
  }, [ano, mes, pessoaId, isAdmin, setParams]);

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    setLoading(true);
    setErro(null);
    const desta = `${pessoa.id}|${ano}|${mes}`;
    carregarDadosDoMes(pessoa, ano, mes)
      .then((d) => {
        if (!ativo) return;
        setDados(d);
        setDadosDe(desta);
      })
      .catch((e: unknown) => ativo && setErro(e instanceof Error ? e.message : 'Erro ao carregar.'))
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [pessoa, ano, mes, versao]);

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    const desta = `${pessoa.id}|${ano}|${mes}`;
    const refIdx = mesIdx({ ano, mes });
    const de = idxParaRef(refIdx + 1);
    const ate = idxParaRef(refIdx + 12);
    Promise.all([
      contasService.lancamentos(pessoa.id, comp(de.ano, de.mes), comp(ate.ano, ate.mes)),
      comprasService.parcelasDoPeriodo(de, ate, pessoa.nome),
    ])
      .then(([lancamentos, parcelas]) => {
        if (!ativo) return;
        const porMes = agruparPorMes(parcelas);
        const cartao = Array.from({ length: 12 }, (_, k) => refIdx + 1 + k).map((idx) => ({
          idx,
          parcelas: porMes.get(idx) ?? [],
        }));
        setFuturoBruto({ chave: desta, lancamentos, cartao });
        setFuturoFalhouEm(null);
      })
      .catch(() => {
        if (ativo) setFuturoFalhouEm(desta);
      });
    return () => {
      ativo = false;
    };
  }, [pessoa, ano, mes, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  useAoVoltar(recarregar);

  const salvarRenda = useCallback(
    async (valor: number | null) => {
      if (!pessoa) return undefined;
      const r = await rendaService.salvar(ano, mes, pessoa.id, valor);
      setDados((d) => (d ? { ...d, renda: r.valor, rendaHerdada: r.herdada, rendaDoCadastro: r.doCadastro } : d));
      return r;
    },
    [pessoa, ano, mes],
  );

  const salvarConta = useCallback(
    async (input: ContaInput, id?: string) => {
      if (id) await contasService.editar(id, input, competencia);
      else await contasService.criar(input);
      recarregar();
    },
    [competencia, recarregar],
  );

  const excluirConta = useCallback(
    async (id: string, encerrarAPartirDoMes: boolean) => {
      await contasService.excluir(id, encerrarAPartirDoMes ? competencia : undefined);
      recarregar();
    },
    [competencia, recarregar],
  );

  const atualizarLancamento = useCallback(async (id: string, input: LancamentoInput) => {
    const troca = (paga: boolean) =>
      setDados((d) => (d ? { ...d, lancamentos: d.lancamentos.map((l) => (l.id === id ? { ...l, paga } : l)) } : d));
    if (input.paga !== undefined && input.valor === undefined) troca(input.paga);
    let atualizado: Lancamento;
    try {
      atualizado = await contasService.atualizarLancamento(id, input);
    } catch (e) {
      if (input.paga !== undefined && input.valor === undefined) troca(!input.paga);
      throw e;
    }
    setDados((d) => (d ? { ...d, lancamentos: d.lancamentos.map((l) => (l.id === id ? atualizado : l)) } : d));
    if (input.valor !== undefined) setVersao((v) => v + 1);
  }, []);

  const marcarFatura = useCallback(
    async (paga: boolean) => {
      if (!pessoa) return;
      setDados((d) => (d ? { ...d, faturaPaga: paga } : d));
      try {
        const r = await faturaService.salvar(ano, mes, pessoa.id, paga);
        setDados((d) => (d ? { ...d, faturaPaga: r.paga } : d));
      } catch (e) {
        setDados((d) => (d ? { ...d, faturaPaga: !paga } : d));
        throw e;
      }
    },
    [pessoa, ano, mes],
  );

  const anteciparParcelas = useCallback(
    async (contaId: string, dados: AntecipacaoInput) => {
      await contasService.antecipar(contaId, dados);
      recarregar();
    },
    [recarregar],
  );

  const desfazerAntecipacao = useCallback(
    async (contaId: string) => {
      await contasService.desfazerAntecipacao(contaId);
      recarregar();
    },
    [recarregar],
  );

  const visao = useMemo(
    () =>
      dados
        ? calcularVisao({
            ref: { ano, mes },
            lancamentos: dados.lancamentos,
            contas: dados.contas,
            parcelasCartao: dados.parcelasCartao,
            cartaoPorMes: dados.cartaoPorMes,
            renda: dados.renda,
            faturaPaga: dados.faturaPaga,
            hoje: new Date(),
          })
        : null,
    [dados, ano, mes],
  );

  const futuro = useMemo(
    () =>
      futuroBruto && futuroBruto.chave === chave && dados
        ? calcularFuturo(mesIdx({ ano, mes }), futuroBruto.lancamentos, futuroBruto.cartao, dados.renda)
        : null,
    [futuroBruto, chave, dados, ano, mes],
  );

  const anos = useMemo(
    () => [...new Set([...anosCompra, hoje.getFullYear(), hoje.getFullYear() + 1, ano])].sort((a, b) => b - a),
    [anosCompra, ano], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const value: GestaoFinanceiraValue = {
    ano,
    mes,
    pessoa,
    pessoas,
    anos,
    categorias,
    setAno,
    setMes,
    setPessoaId,
    competencia,
    loading,
    erro,
    carregandoPessoas,
    erroPessoas,
    recarregar,
    recarregarPessoas: () => void carregarPessoas(),
    visao,
    futuro,
    futuroIndisponivel: futuroFalhouEm !== null && futuroFalhouEm === chave,
    contas: dados?.contas ?? [],
    renda: dados?.renda ?? null,
    rendaHerdada: dados?.rendaHerdada ?? false,
    rendaDoCadastro: dados?.rendaDoCadastro ?? false,
    salvarRenda,
    salvarConta,
    excluirConta,
    atualizarLancamento,
    marcarFatura,
    anteciparParcelas,
    desfazerAntecipacao,
  };

  return <GestaoFinanceiraContext.Provider value={value}>{children}</GestaoFinanceiraContext.Provider>;
}

export function useGestaoFinanceira(): GestaoFinanceiraValue {
  const ctx = useContext(GestaoFinanceiraContext);
  if (!ctx) throw new Error('useGestaoFinanceira deve ser usado dentro de <GestaoFinanceiraProvider>');
  return ctx;
}
