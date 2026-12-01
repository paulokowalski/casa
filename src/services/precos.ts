import { api, apiErrorMessage } from './api';
import { API_URLS } from '../config/urls';
import type { PainelPrecos, ProdutoInput, ProdutoMonitorado } from '../types/precos';

async function comErro<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}

export const precosService = {
  /** @param dias dias de histórico no gráfico (0 = tudo) */
  painel: (dias: number) =>
    comErro(
      api.get<PainelPrecos>(API_URLS.PRECOS, { params: { dias } }),
      'Não foi possível carregar o histórico de preços.',
    ),

  criar: (produto: ProdutoInput) =>
    comErro(api.post<ProdutoMonitorado>(API_URLS.PRECOS_PRODUTOS, produto), 'Não foi possível cadastrar o produto.'),

  /** Também serve para pausar/retomar (ativo). */
  atualizar: (id: number, produto: ProdutoInput) =>
    comErro(api.put<ProdutoMonitorado>(API_URLS.PRECOS_PRODUTO_ID(id), produto), 'Não foi possível salvar o produto.'),

  /** Apaga também o histórico de preços e os alertas do produto. */
  remover: (id: number) =>
    comErro(api.delete<void>(API_URLS.PRECOS_PRODUTO_ID(id)), 'Não foi possível excluir o produto.'),
};
