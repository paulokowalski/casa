import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type {
  CompraPreco,
  CompraPrecoInput,
  PainelPrecos,
  PalavraDoAnuncio,
  ProdutoInput,
  ProdutoMonitorado,
} from '../types/precos';

export const precosService = {
  /** @param dias dias de histórico no gráfico (0 = tudo) */
  painel: (dias: number) =>
    comErro(
      api.get<PainelPrecos>(API_URLS.PRECOS, { params: { dias } }),
      'Não foi possível carregar o histórico de preços.',
    ),

  criar: (produto: ProdutoInput) =>
    comErro(api.post<ProdutoMonitorado>(API_URLS.PRECOS_PRODUTOS, produto), 'Não foi possível cadastrar o produto.'),

  atualizar: (id: number, produto: ProdutoInput) =>
    comErro(api.put<ProdutoMonitorado>(API_URLS.PRECOS_PRODUTO_ID(id), produto), 'Não foi possível salvar o produto.'),

  definirAtivo: (id: number, ativo: boolean) =>
    comErro(
      api.put<ProdutoMonitorado>(API_URLS.PRECOS_PRODUTO_ATIVO(id), { ativo }),
      ativo ? 'Não foi possível retomar o produto.' : 'Não foi possível pausar o produto.',
    ),

  palavrasDoAnuncio: (id: number, titulo: string) =>
    comErro(
      api.get<PalavraDoAnuncio[]>(API_URLS.PRECOS_PALAVRAS_DO_ANUNCIO(id), { params: { titulo } }),
      'Não foi possível ler as palavras do anúncio.',
    ),

  proibirPalavra: (id: number, palavra: string) =>
    comErro(
      api.post<{ precosApagados: number }>(API_URLS.PRECOS_PALAVRAS_PROIBIDAS(id), { palavra }),
      'Não foi possível proibir a palavra.',
    ),

  listarCompras: () =>
    comErro(api.get<CompraPreco[]>(API_URLS.PRECOS_COMPRAS), 'Não foi possível carregar os produtos comprados.'),

  registrarCompra: (nova: { produtoId: number; vigiar: boolean; compra: CompraPrecoInput }) =>
    comErro(api.post<CompraPreco>(API_URLS.PRECOS_COMPRAS, nova), 'Não foi possível registrar a compra.'),

  atualizarCompra: (id: number, compra: CompraPrecoInput) =>
    comErro(api.put<CompraPreco>(API_URLS.PRECOS_COMPRA_ID(id), compra), 'Não foi possível salvar a compra.'),

  desfazerCompra: (id: number) =>
    comErro(api.delete<void>(API_URLS.PRECOS_COMPRA_ID(id)), 'Não foi possível desfazer a compra.'),

  /** Apaga também o histórico de preços e os alertas do produto. */
  remover: (id: number) =>
    comErro(api.delete<void>(API_URLS.PRECOS_PRODUTO_ID(id)), 'Não foi possível excluir o produto.'),
};
