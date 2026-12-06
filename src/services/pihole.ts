import type { AxiosRequestConfig } from 'axios';
import { api, apiErrorMessage } from './api';
import { API_URLS } from '../config/urls';
import type {
  AparelhoPihole,
  BloqueioPihole,
  DominioPihole,
  FiltroConsultasPihole,
  ListaPihole,
  NovaListaPihole,
  NovoDominioPihole,
  PaginaConsultasPihole,
  RankingPihole,
  ResultadoAcaoPihole,
  ResumoPihole,
  SistemaPihole,
} from '../types/pihole';

async function comErro<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}

/** Atualizar as listas baixa tudo de novo e pode levar alguns minutos. */
const ESPERA_ATUALIZAR_LISTAS_MS = 10 * 60_000;

export const piholeService = {
  resumo: () => comErro(api.get<ResumoPihole>(API_URLS.PIHOLE_RESUMO), 'Não foi possível ler o Pi-hole.'),

  ranking: (quantidade = 10) =>
    comErro(
      api.get<RankingPihole>(API_URLS.PIHOLE_RANKING, { params: { quantidade } }),
      'Não foi possível ler os mais consultados.',
    ),

  consultas: (filtro: FiltroConsultasPihole) =>
    comErro(
      api.get<PaginaConsultasPihole>(API_URLS.PIHOLE_CONSULTAS, {
        params: Object.fromEntries(Object.entries(filtro).filter(([, v]) => v !== undefined && v !== null && v !== '')),
      }),
      'Não foi possível ler o registro de consultas.',
    ),

  aparelhos: () =>
    comErro(api.get<AparelhoPihole[]>(API_URLS.PIHOLE_APARELHOS), 'Não foi possível ler os aparelhos da rede.'),

  sistema: () => comErro(api.get<SistemaPihole>(API_URLS.PIHOLE_SISTEMA), 'Não foi possível ler o sistema do Pi-hole.'),

  alterarBloqueio: (ligado: boolean, segundos?: number) =>
    comErro(
      api.put<BloqueioPihole>(API_URLS.PIHOLE_BLOQUEIO, { ligado, segundos: segundos ?? null }),
      'Não foi possível mudar o bloqueio.',
    ),

  atualizarListas: () =>
    comErro(
      api.post<ResultadoAcaoPihole>(API_URLS.PIHOLE_ATUALIZAR_LISTAS, null, { timeout: ESPERA_ATUALIZAR_LISTAS_MS }),
      'Não foi possível atualizar as listas.',
    ),

  reiniciarDns: () =>
    comErro(api.post<ResultadoAcaoPihole>(API_URLS.PIHOLE_REINICIAR_DNS), 'Não foi possível reiniciar o DNS.'),

  apagarMensagem: (id: number) =>
    comErro(api.delete<void>(API_URLS.PIHOLE_MENSAGEM_ID(id)), 'Não foi possível apagar a mensagem.'),

  dominios: () => comErro(api.get<DominioPihole[]>(API_URLS.PIHOLE_DOMINIOS), 'Não foi possível ler os domínios.'),

  adicionarDominio: (novo: NovoDominioPihole) =>
    comErro(api.post<DominioPihole>(API_URLS.PIHOLE_DOMINIOS, novo), 'Não foi possível adicionar o domínio.'),

  alterarDominio: (id: number, ativo: boolean) =>
    comErro(api.put<DominioPihole>(API_URLS.PIHOLE_DOMINIO_ID(id), { ativo }), 'Não foi possível alterar o domínio.'),

  removerDominio: (id: number, config?: AxiosRequestConfig) =>
    comErro(api.delete<void>(API_URLS.PIHOLE_DOMINIO_ID(id), config), 'Não foi possível remover o domínio.'),

  listas: () => comErro(api.get<ListaPihole[]>(API_URLS.PIHOLE_LISTAS), 'Não foi possível ler as listas.'),

  adicionarLista: (nova: NovaListaPihole) =>
    comErro(api.post<ListaPihole>(API_URLS.PIHOLE_LISTAS, nova), 'Não foi possível adicionar a lista.'),

  alterarLista: (id: number, ativa: boolean) =>
    comErro(api.put<ListaPihole>(API_URLS.PIHOLE_LISTA_ID(id), { ativa }), 'Não foi possível alterar a lista.'),

  removerLista: (id: number) =>
    comErro(api.delete<void>(API_URLS.PIHOLE_LISTA_ID(id)), 'Não foi possível remover a lista.'),
};
