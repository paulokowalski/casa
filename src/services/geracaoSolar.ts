import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { RetornoSolar, SaudeSolar, SistemaSolar } from '../types/geracaoSolar';

export const geracaoSolarService = {
  saude: () => comErro(api.get<SaudeSolar>(API_URLS.GERACAO_SOLAR_SAUDE), 'Não foi possível conferir o sistema.'),
  retorno: (ano: string, mes: string) =>
    comErro(api.get<RetornoSolar>(API_URLS.GERACAO_SOLAR_RETORNO(ano, mes)), 'Não foi possível calcular a economia.'),
  sistema: () => comErro(api.get<SistemaSolar>(API_URLS.GERACAO_SOLAR_SISTEMA), 'Não foi possível ler o custo.'),
  salvarSistema: (sistema: SistemaSolar) =>
    comErro(api.put<SistemaSolar>(API_URLS.GERACAO_SOLAR_SISTEMA, sistema), 'Não foi possível gravar o custo.'),
};
