import axios, { AxiosHeaders, isAxiosError, type AxiosRequestConfig } from 'axios';
import { API_BASE_URL, API_URLS } from '../config/urls';
import { EVENTO_SESSAO_EXPIRADA, ehDoLoginGuardado, sessaoStorage } from './sessao';
import { mensagemDoErro } from '../utils/erros';

export const api = axios.create({ baseURL: API_BASE_URL });

/** Pedido que chega à API mesmo se a página estiver fechando (fetch com keepalive; o XHR seria cancelado). */
export const SOBREVIVE_A_SAIDA: AxiosRequestConfig = { adapter: 'fetch', fetchOptions: { keepalive: true } };

api.interceptors.request.use((config) => {
  const token = sessaoStorage.ler()?.token;
  if (token) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: unknown) => {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.endsWith(API_URLS.AUTH_LOGIN) &&
      ehDoLoginGuardado(error.config?.headers.get('Authorization'))
    ) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as { mensagem?: string; message?: string; error?: string } | undefined;
    return data?.mensagem || data?.message || data?.error || fallback;
  }
  return mensagemDoErro(error, fallback);
}

/** Devolve os dados da resposta; se der erro, um Error com a mensagem da API (ou a mensagem padrão da tela). */
export async function comErro<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}
