import type { AxiosRequestConfig } from 'axios';
import { api, apiErrorMessage } from './api';
import { API_URLS } from '../config/urls';
import type {
  CompromissoInput,
  ConfiguracaoAgenda,
  ConfiguracaoAgendaInput,
  EstadoGoogle,
  ItemAgenda,
} from '../types/agenda';

async function comErro<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}

export const agendaService = {
  itens: (de: string, ate: string) =>
    comErro(api.get<ItemAgenda[]>(API_URLS.AGENDA, { params: { de, ate } }), 'Não foi possível carregar a agenda.'),

  criar: (dados: CompromissoInput) =>
    comErro(api.post<ItemAgenda>(API_URLS.AGENDA_COMPROMISSOS, dados), 'Não foi possível marcar o compromisso.'),

  compromisso: (id: string) =>
    comErro(api.get<ItemAgenda>(API_URLS.AGENDA_COMPROMISSO(id)), 'Não foi possível abrir o compromisso.'),

  atualizar: (id: string, dados: CompromissoInput) =>
    comErro(api.put<ItemAgenda>(API_URLS.AGENDA_COMPROMISSO(id), dados), 'Não foi possível salvar o compromisso.'),

  concluir: (id: string, feito: boolean) =>
    comErro(
      feito
        ? api.post<ItemAgenda>(API_URLS.AGENDA_COMPROMISSO_CONCLUIDO(id))
        : api.delete<ItemAgenda>(API_URLS.AGENDA_COMPROMISSO_CONCLUIDO(id)),
      'Não foi possível marcar o compromisso.',
    ),

  excluir: (id: string, config?: AxiosRequestConfig) =>
    comErro(api.delete<void>(API_URLS.AGENDA_COMPROMISSO(id), config), 'Não foi possível excluir o compromisso.'),

  configuracao: () =>
    comErro(api.get<ConfiguracaoAgenda>(API_URLS.AGENDA_CONFIGURACAO), 'Não foi possível carregar a configuração.'),

  salvarConfiguracao: (dados: ConfiguracaoAgendaInput) =>
    comErro(
      api.put<ConfiguracaoAgenda>(API_URLS.AGENDA_CONFIGURACAO, dados),
      'Não foi possível salvar a configuração.',
    ),

  testarTelegram: () =>
    comErro(api.post<void>(API_URLS.AGENDA_TESTE_TELEGRAM), 'Não foi possível mandar a mensagem de teste.'),

  google: () => comErro(api.get<EstadoGoogle>(API_URLS.AGENDA_GOOGLE), 'Não foi possível ver a ligação com o Google.'),

  conectarGoogle: () =>
    comErro(
      api.post<{ url: string }>(API_URLS.AGENDA_GOOGLE_CONEXAO),
      'Não foi possível começar a conexão com o Google.',
    ),

  concluirGoogle: (endereco: string) =>
    comErro(
      api.post<EstadoGoogle>(API_URLS.AGENDA_GOOGLE_CONCLUIR, { endereco }),
      'Não foi possível terminar a conexão com o Google.',
    ),

  sincronizarGoogle: () =>
    comErro(api.post<void>(API_URLS.AGENDA_GOOGLE_SINCRONIZACAO), 'Não foi possível sincronizar com o Google.'),

  desconectarGoogle: () => comErro(api.delete<void>(API_URLS.AGENDA_GOOGLE), 'Não foi possível desconectar o Google.'),
};
