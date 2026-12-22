import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { usePessoa, type Pessoa } from './PessoaContext';
import { useUsuario } from './AuthContext';
import { useAvisosDoSistema } from './AvisosContext';
import { filtrosService } from '../services/financas';
import { calcularVisao, type VisaoMensal } from '../lib/financas/visaoMensal';
import { idxParaRef, mesIdx } from '../lib/financas/parcelas';
import type { Passo } from '../lib/financas/mesVizinho';
import type { Futuro } from '../lib/financas/futuro';
import type { AntecipacaoInput, Competencia, Conta, ContaInput, Fatura, LancamentoInput, Renda } from '../types/contas';
import type { Item } from '../types/financas';
import { mesPadrao } from '../utils/mesPadrao';
import { anoMesDaUrl, comParametros } from '../utils/filtrosNaUrl';
import { useAoVoltar } from '../hooks/useAoVoltar';
import { useParametrosDaUrl } from '../hooks/useParametrosDaUrl';
import { competenciaDe } from '../lib/financas/dadosDoMes';
import { useDadosDoMes } from '../hooks/useDadosDoMes';
import { useFuturoDoMes } from '../hooks/useFuturoDoMes';
import { anosParaEscolher } from '../lib/financas/anosParaEscolher';
import { useAcoesDoMes } from '../hooks/useAcoesDoMes';

type GestaoFinanceiraValue = {
  ano: number;
  mes: number;
  pessoa: Pessoa | null;
  pessoas: Pessoa[];
  anos: number[];
  categorias: Item[];
  irParaMes: (ref: { ano: number; mes: number }) => void;
  andarMes: (passo: Passo) => void;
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
  marcarFatura: (fatura: Fatura, paga: boolean) => Promise<void>;
  anteciparParcelas: (contaId: string, dados: AntecipacaoInput) => Promise<void>;
  desfazerAntecipacao: (contaId: string) => Promise<void>;
};

const GestaoFinanceiraContext = createContext<GestaoFinanceiraValue | null>(null);

export function GestaoFinanceiraProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { pessoas: todas, loading: carregandoPessoas, erro: erroPessoas, carregarPessoas } = usePessoa();
  const { id: usuarioId, isAdmin } = useUsuario();
  const { versaoDosPagamentos, recarregarFinancas } = useAvisosDoSistema();
  const pessoas = useMemo(
    () => (isAdmin ? todas : todas.filter((p) => p.id === usuarioId)),
    [todas, isAdmin, usuarioId],
  );
  const hoje = new Date();
  const [params, trocar] = useParametrosDaUrl();
  const { ano, mes } = anoMesDaUrl(params) ?? mesPadrao(hoje);
  const idPedido = Number(params.get('pessoa')) || usuarioId;
  const [anosCompra, setAnosCompra] = useState<number[]>([]);
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [versao, setVersao] = useState(0);

  const pessoa = pessoas.find((p) => p.id === idPedido) ?? pessoas[0] ?? null;
  const pessoaId = pessoa?.id ?? idPedido;
  const competencia = competenciaDe(ano, mes);
  const mesDaPessoa = { pessoa, ano, mes, versao: versao + versaoDosPagamentos };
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

  const trocarNaUrl = useCallback(
    (valores: { ano?: number; mes?: number; pessoa?: number | null }) =>
      trocar((atuais) => comParametros(atuais, valores)),
    [trocar],
  );
  const irParaMes = useCallback((ref: { ano: number; mes: number }) => trocarNaUrl(ref), [trocarNaUrl]);
  const andarMes = useCallback(
    (passo: Passo) =>
      trocar((atuais) => {
        const aberto = anoMesDaUrl(atuais) ?? { ano, mes };
        return comParametros(atuais, { ...idxParaRef(mesIdx(aberto) + passo) });
      }),
    [trocar, ano, mes],
  );
  const setPessoaId = useCallback((id: number) => trocarNaUrl({ pessoa: id }), [trocarNaUrl]);

  useEffect(() => {
    trocar((atuais) =>
      comParametros(atuais, { ...(anoMesDaUrl(atuais) ?? { ano, mes }), pessoa: isAdmin ? pessoaId : null }),
    );
  }, [ano, mes, pessoaId, isAdmin, trocar, params]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  useAoVoltar(recarregar);
  const recarregarTudo = useCallback(() => {
    recarregar();
    recarregarFinancas();
  }, [recarregar, recarregarFinancas]);

  const {
    salvarRenda,
    salvarConta,
    excluirConta,
    atualizarLancamento,
    marcarFatura,
    anteciparParcelas,
    desfazerAntecipacao,
  } = useAcoesDoMes({
    pessoa,
    ano,
    mes,
    competencia,
    setDados,
    recarregar: recarregarTudo,
    avisarPagamento: recarregarFinancas,
  });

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
            faturas: dados.faturas,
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
    irParaMes,
    andarMes,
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
