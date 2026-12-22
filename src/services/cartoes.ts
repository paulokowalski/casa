import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { Cartao, CartaoInput, FaturaDoCartao, FaturaEmAberto, SituacaoDaFatura } from '../types/cartoes';

export const cartoesService = {
  listar: () => comErro(api.get<Cartao[]>(API_URLS.CARTOES), 'Não foi possível carregar os cartões.'),

  faturasEmAberto: () =>
    comErro(
      api.get<FaturaEmAberto[]>(API_URLS.CARTOES_FATURAS_EM_ABERTO),
      'Não foi possível carregar as faturas em aberto.',
    ),

  criar: (dados: CartaoInput) =>
    comErro(api.post<Cartao>(API_URLS.CARTOES, dados), 'Não foi possível cadastrar o cartão.'),

  atualizar: (id: string, dados: CartaoInput) =>
    comErro(api.put<Cartao>(API_URLS.CARTAO_ID(id), dados), 'Não foi possível salvar o cartão.'),

  faturas: (id: string) =>
    comErro(api.get<FaturaDoCartao[]>(API_URLS.CARTAO_FATURAS(id)), 'Não foi possível carregar as faturas do cartão.'),

  marcarFatura: (id: string, ano: number, mes: number, paga: boolean) =>
    comErro(
      api.put<SituacaoDaFatura>(API_URLS.CARTAO_FATURA(id, ano, mes), { paga }),
      'Não foi possível salvar a situação da fatura.',
    ),

  excluir: (id: string) => comErro(api.delete<void>(API_URLS.CARTAO_ID(id)), 'Não foi possível excluir o cartão.'),
};
