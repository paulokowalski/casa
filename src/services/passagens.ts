import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type {
  CompraGravada,
  CompraPassagem,
  CompraPassagemInput,
  NovaCompraPassagem,
  Passagens,
  RotaPassagem,
  RotaPassagemInput,
} from '../types/passagens';

export const passagensService = {
  /** @param dias dias de histórico no gráfico (0 = tudo) */
  listar: (dias: number) =>
    comErro(
      api.get<Passagens>(API_URLS.PASSAGENS, { params: { dias } }),
      'Não foi possível carregar o histórico de passagens.',
    ),

  criarRota: (rota: RotaPassagemInput) =>
    comErro(api.post<RotaPassagem>(API_URLS.PASSAGENS_ROTAS, rota), 'Não foi possível criar a rota.'),

  atualizarRota: (id: number, rota: RotaPassagemInput) =>
    comErro(api.put<RotaPassagem>(API_URLS.PASSAGENS_ROTA_ID(id), rota), 'Não foi possível salvar a rota.'),

  definirAtiva: (id: number, ativa: boolean) =>
    comErro(
      api.put<RotaPassagem>(API_URLS.PASSAGENS_ROTA_ATIVA(id), { ativa }),
      ativa ? 'Não foi possível retomar a rota.' : 'Não foi possível pausar a rota.',
    ),

  /** @param historico true = apaga também os preços e alertas da rota */
  removerRota: (id: number, historico: boolean) =>
    comErro(
      api.delete<void>(API_URLS.PASSAGENS_ROTA_ID(id), { params: { historico } }),
      'Não foi possível remover a rota.',
    ),

  listarCompras: () =>
    comErro(api.get<CompraPassagem[]>(API_URLS.PASSAGENS_COMPRAS), 'Não foi possível carregar as passagens compradas.'),

  registrarCompra: (nova: NovaCompraPassagem) =>
    comErro(api.post<CompraGravada>(API_URLS.PASSAGENS_COMPRAS, nova), 'Não foi possível registrar a compra.'),

  atualizarCompra: (id: number, compra: CompraPassagemInput) =>
    comErro(api.put<CompraGravada>(API_URLS.PASSAGENS_COMPRA_ID(id), compra), 'Não foi possível salvar a compra.'),

  desfazerCompra: (id: number, tirarDaAgenda: boolean) =>
    comErro(
      api.delete<void>(API_URLS.PASSAGENS_COMPRA_ID(id), { params: { tirarDaAgenda } }),
      'Não foi possível desfazer a compra.',
    ),
};
