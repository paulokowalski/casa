import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { ArAgora, ArComando, ArComSol, ArDia, ArHoras, ArResumoDia } from '../types/arCondicionado';

export const arCondicionadoService = {
  agora: () => comErro(api.get<ArAgora>(API_URLS.AR_CONDICIONADO), 'Não foi possível ler os ares agora.'),

  dia: (data: string) =>
    comErro(
      api.get<ArDia>(API_URLS.AR_CONDICIONADO_DIA, { params: { data } }),
      'Não foi possível carregar o dia do ar.',
    ),

  dias: (de: string, ate: string) =>
    comErro(
      api.get<ArResumoDia[]>(API_URLS.AR_CONDICIONADO_DIAS, { params: { de, ate } }),
      'Não foi possível carregar o uso por dia.',
    ),

  horas: (de: string, ate: string) =>
    comErro(
      api.get<ArHoras[]>(API_URLS.AR_CONDICIONADO_HORAS, { params: { de, ate } }),
      'Não foi possível carregar o uso por hora.',
    ),

  sol: (de: string, ate: string) =>
    comErro(
      api.get<ArComSol[]>(API_URLS.AR_CONDICIONADO_SOL, { params: { de, ate } }),
      'Não foi possível carregar o consumo com sol.',
    ),

  comando: (c: ArComando) =>
    comErro(api.post<void>(API_URLS.AR_CONDICIONADO_COMANDO, c), 'Não foi possível mandar o comando ao ar.'),

  desligarEm: (aparelho: string, horas: number | null) =>
    comErro(
      api.put<void>(API_URLS.AR_CONDICIONADO_DESLIGAR_EM, { aparelho, horas }),
      'Não foi possível programar o desligamento.',
    ),

  definirLimiteLigado: (aparelho: string, horas: number | null) =>
    comErro(
      api.put<void>(API_URLS.AR_CONDICIONADO_LIMITE_LIGADO, { aparelho, horas }),
      'Não foi possível gravar o limite de horas ligado.',
    ),

  definirPotenciaNominal: (aparelho: string, watts: number | null) =>
    comErro(
      api.put<void>(API_URLS.AR_CONDICIONADO_POTENCIA_NOMINAL, { aparelho, watts }),
      'Não foi possível gravar a potência da etiqueta.',
    ),
};
