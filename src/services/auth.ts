import { api, comErro, SOBREVIVE_A_SAIDA } from './api';
import { API_URLS } from '../config/urls';
import type { Sessao, Usuario } from '../types/auth';

export const authService = {
  login: (email: string, senha: string) => api.post<Sessao>(API_URLS.AUTH_LOGIN, { email, senha }).then((r) => r.data),
  me: () => api.get<Usuario>(API_URLS.AUTH_ME).then((r) => r.data),
  trocarSenha: (senhaAtual: string, novaSenha: string) =>
    comErro(api.post<Sessao>(API_URLS.AUTH_SENHA, { senhaAtual, novaSenha }), 'Não foi possível trocar a senha.'),
  abrirFotos: () =>
    api.post<void>(API_URLS.CRESCIMENTO_FOTOS_SESSAO).then(
      () => undefined,
      () => undefined,
    ),
  /** Ao sair: apaga o cookie que abre as fotos do Crescimento neste navegador. */
  fecharFotos: () =>
    api.delete<void>(API_URLS.CRESCIMENTO_FOTOS_SESSAO, SOBREVIVE_A_SAIDA).then(
      () => undefined,
      () => undefined,
    ),
};
