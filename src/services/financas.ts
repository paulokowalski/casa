import { isAxiosError } from 'axios';
import { api, apiErrorMessage, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { CompraInput, CompraRegistro, DespesaMes, Item, Parcela, TipoDeLancamento } from '../types/financas';
import type { MesRef } from '../lib/financas/parcelas';

const competencia = (r: MesRef) => `${r.ano}-${String(r.mes).padStart(2, '0')}`;

export const TODOS = 'TODOS';

/** Lista dos filtros; em erro, lança com a mensagem da API (a tela avisa em vez de abrir vazia). */
const filtro = <T extends Item = Item>(url: string, mensagem: string) =>
  comErro(api.get<T[]>(url), mensagem).then((d) => (Array.isArray(d) ? d : []));

export const filtrosService = {
  anos: () => filtro(API_URLS.FILTRO_ANOS, 'Não foi possível carregar os anos.'),
  meses: (ano: string) => filtro(API_URLS.FILTRO_MESES(ano), 'Não foi possível carregar os meses.'),
  pessoas: (ano: string, mes: string) =>
    filtro(API_URLS.FILTRO_PESSOAS(ano, mes), 'Não foi possível carregar as pessoas.'),
  cartoes: (ano: string, mes: string, pessoa: string) =>
    filtro(API_URLS.FILTRO_CARTAO(ano, mes, pessoa), 'Não foi possível carregar os cartões.'),
  categorias: () => filtro(API_URLS.FILTRO_CATEGORIAS, 'Não foi possível carregar as categorias.'),
  tiposLancamento: () =>
    filtro<TipoDeLancamento>(API_URLS.FILTRO_TIPOS_LANCAMENTOS, 'Não foi possível carregar os cartões.'),
};

export const comprasService = {
  /** Parcelas do mês da pessoa. Em erro, lança com a mensagem da API. */
  async parcelasDoMes(
    ano: string | number,
    mes: string | number,
    pessoa: string,
    cartao = TODOS,
    ultimaParcela = TODOS,
  ): Promise<Parcela[]> {
    const res = await comErro(
      api.get<{ compras?: Parcela[] }>(
        API_URLS.COMPRA(ano, String(mes).padStart(2, '0'), pessoa, cartao || TODOS, ultimaParcela || TODOS),
      ),
      'Não foi possível carregar as parcelas do mês.',
    );
    return res?.compras ?? [];
  },

  /** Parcelas de todos os meses de `de` até `ate` (inclusive) numa única chamada. Em erro, lança com a mensagem da API. */
  async parcelasDoPeriodo(de: MesRef, ate: MesRef, pessoa: string, cartao = TODOS): Promise<Parcela[]> {
    const res = await comErro(
      api.get<{ compras?: Parcela[] }>(
        API_URLS.COMPRA_PERIODO(competencia(de), competencia(ate), pessoa, cartao || TODOS),
      ),
      'Não foi possível carregar as parcelas do cartão.',
    );
    return res?.compras ?? [];
  },

  /** Compras da pessoa (e do cartão, se informado), já filtradas no backend. Em erro, lança com a mensagem da API. */
  async todas(pessoa: string, cartao = TODOS): Promise<CompraRegistro[]> {
    const res = await comErro(
      api.get<CompraRegistro[]>(API_URLS.COMPRAS(pessoa, cartao || TODOS)),
      'Não foi possível carregar as compras.',
    );
    return Array.isArray(res) ? res : [];
  },

  async criar(dados: CompraInput): Promise<void> {
    try {
      await api.post(API_URLS.COMPRA_ID(), normalizar(dados));
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Não foi possível cadastrar a transação.'), { cause: error });
    }
  },

  async editar(id: string, dados: CompraInput): Promise<void> {
    try {
      await api.put(API_URLS.COMPRA_ID(id), normalizar(dados));
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Não foi possível salvar a transação.'), { cause: error });
    }
  },

  async excluir(id: string): Promise<void> {
    try {
      await api.delete(API_URLS.COMPRA_ID(id));
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Não foi possível excluir a transação.'), { cause: error });
    }
  },
};

export const despesasService = {
  /** Totais do cartão por mês; um ano sem compras (404) volta vazio, os outros erros são lançados. */
  async doAno(ano: string, pessoa: string): Promise<Record<string, DespesaMes>> {
    try {
      const res = await api.get<{ despesasPorMes?: Record<string, DespesaMes> }>(API_URLS.DESPESA_SEM_MES(ano, pessoa));
      return res.data?.despesasPorMes ?? {};
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return {};
      throw new Error(apiErrorMessage(error, 'Não foi possível carregar os totais do cartão.'), { cause: error });
    }
  },
};

function normalizar(d: CompraInput) {
  return {
    nomeProduto: d.nomeProduto,
    valorProduto: Number(d.valorProduto),
    dataCompra: d.dataCompra,
    primeiraFatura: d.primeiraFatura,
    numeroParcelas: Number(d.numeroParcelas),
    nomePessoaCompra: d.nomePessoaCompra,
    tipoLancamentoId: d.tipoLancamentoId || null,
    categoriaId: d.categoriaId || null,
  };
}

/** Id e nome de cada pessoa: o que a Gestão de Cartão precisa para guardar o orçamento. */
export const pessoasService = {
  listar: () =>
    comErro(api.get<{ id: number; nome: string }[]>(API_URLS.PESSOAS), 'Não foi possível carregar as pessoas.'),
};
