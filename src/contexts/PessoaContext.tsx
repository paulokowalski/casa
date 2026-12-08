import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, apiErrorMessage } from '../services/api';
import { API_URLS } from '../config/urls';
import type { Papel } from '../types/auth';

export interface Pessoa {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  ativo: boolean;
  temAcesso: boolean;
  /** Renda líquida do cadastro (base da Gestão financeira); só vem para o admin e para a própria pessoa. */
  renda: number | null;
  /** Orçamento mensal do cartão (base da Gestão de Cartão); só vem para o admin e para a própria pessoa. */
  orcamentoCartao: number | null;
}

export interface PessoaInput {
  nome: string;
  email: string;
  senha?: string;
  papel: Papel;
  ativo: boolean;
  /** 0 remove a renda do cadastro. */
  renda: number;
  /** 0 remove o orçamento do cadastro. */
  orcamentoCartao: number;
}

interface PessoaContextValue {
  pessoas: Pessoa[];
  /** Começa verdadeiro: até a primeira resposta chegar, "sem pessoas" ainda não quer dizer nada. */
  loading: boolean;
  /** Mensagem quando a lista de pessoas não pôde ser lida. */
  erro: string | null;
  carregarPessoas: () => Promise<void>;
  criarPessoa: (dados: PessoaInput) => Promise<void>;
  editarPessoa: (id: number, dados: PessoaInput) => Promise<void>;
  excluirPessoa: (id: number) => Promise<void>;
}

const PessoaContext = createContext<PessoaContextValue | null>(null);

export function PessoaProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregarPessoas = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const res = await api.get<Pessoa[]>(API_URLS.PESSOAS);
      setPessoas(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      setErro(apiErrorMessage(error, 'Não foi possível carregar as pessoas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const executar = useCallback(
    async (acao: () => Promise<unknown>, mensagemErro: string) => {
      try {
        await acao();
      } catch (error) {
        throw new Error(apiErrorMessage(error, mensagemErro), { cause: error });
      }
      await carregarPessoas();
    },
    [carregarPessoas],
  );

  const criarPessoa = useCallback(
    (dados: PessoaInput) => executar(() => api.post(API_URLS.PESSOAS, dados), 'Erro ao cadastrar pessoa.'),
    [executar],
  );
  const editarPessoa = useCallback(
    (id: number, dados: PessoaInput) =>
      executar(() => api.put(API_URLS.PESSOA_ID(id), dados), 'Erro ao salvar pessoa.'),
    [executar],
  );
  const excluirPessoa = useCallback(
    (id: number) => executar(() => api.delete(API_URLS.PESSOA_ID(id)), 'Erro ao excluir pessoa.'),
    [executar],
  );

  useEffect(() => {
    void carregarPessoas();
  }, [carregarPessoas]);

  const value = useMemo(
    () => ({ pessoas, loading, erro, carregarPessoas, criarPessoa, editarPessoa, excluirPessoa }),
    [pessoas, loading, erro, carregarPessoas, criarPessoa, editarPessoa, excluirPessoa],
  );

  return <PessoaContext.Provider value={value}>{children}</PessoaContext.Provider>;
}

export function usePessoa(): PessoaContextValue {
  const ctx = useContext(PessoaContext);
  if (!ctx) throw new Error('usePessoa deve ser usado dentro de <PessoaProvider>');
  return ctx;
}
