import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePessoa, type Pessoa } from './PessoaContext';
import { useUsuario } from './AuthContext';
import { filtrosService } from '../services/financas';
import { contasService, faturaService, rendaService } from '../services/contas';
import { calcularVisao, type VisaoMensal } from '../lib/financas/visaoMensal';
import type { Futuro } from '../lib/financas/futuro';
import { comLancamentoPago, comLancamentoTrocado, mudaSoAPaga } from '../lib/financas/lancamentosDoMes';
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
import { competenciaDe } from '../lib/financas/dadosDoMes';
import { useDadosDoMes } from '../hooks/useDadosDoMes';
import { useFuturoDoMes } from '../hooks/useFuturoDoMes';
import { anosParaEscolher } from '../lib/financas/anosParaEscolher';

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
  const [versao, setVersao] = useState(0);

  const pessoa = pessoas.find((p) => p.id === pessoaId) ?? null;
  const competencia = competenciaDe(ano, mes);
  const mesDaPessoa = { pessoa, ano, mes, versao };
  const { dados, setDados, loading, erro } = useDadosDoMes(mesDaPessoa);
  const { futuro, futuroIndisponivel } = useFuturoDoMes(mesDaPessoa, dados);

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

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  useAoVoltar(recarregar);

  const salvarRenda = useCallback(
    async (valor: number | null) => {
      if (!pessoa) return undefined;
      const r = await rendaService.salvar(ano, mes, pessoa.id, valor);
      setDados((d) => (d ? { ...d, renda: r.valor, rendaHerdada: r.herdada, rendaDoCadastro: r.doCadastro } : d));
      return r;
    },
    [pessoa, ano, mes, setDados],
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

  const atualizarLancamento = useCallback(
    async (id: string, input: LancamentoInput) => {
      const soAPaga = mudaSoAPaga(input);
      if (soAPaga) setDados((d) => comLancamentoPago(d, id, Boolean(input.paga)));
      let atualizado: Lancamento;
      try {
        atualizado = await contasService.atualizarLancamento(id, input);
      } catch (e) {
        if (soAPaga) setDados((d) => comLancamentoPago(d, id, !input.paga));
        throw e;
      }
      setDados((d) => comLancamentoTrocado(d, atualizado));
      if (input.valor !== undefined) setVersao((v) => v + 1);
    },
    [setDados],
  );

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
    [pessoa, ano, mes, setDados],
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

  const anoAtual = hoje.getFullYear();
  const anos = useMemo(() => anosParaEscolher(anosCompra, ano, anoAtual), [anosCompra, ano, anoAtual]);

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
    futuroIndisponivel,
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
