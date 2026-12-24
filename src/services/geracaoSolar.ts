import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { SaudeSolar } from '../types/geracaoSolar';

export const geracaoSolarService = {
  saude: () => comErro(api.get<SaudeSolar>(API_URLS.GERACAO_SOLAR_SAUDE), 'Não foi possível conferir o sistema.'),
};
