import type { Sessao } from '../types/auth';
import { ehObjeto } from '../utils/chaves';

const CHAVE = 'casa.sessao';

export const EVENTO_SESSAO_EXPIRADA = 'casa:sessao-expirada';

function ehSessao(valor: unknown): valor is Sessao {
  return (
    ehObjeto(valor) &&
    typeof valor.token === 'string' &&
    valor.token !== '' &&
    typeof valor.expiraEm === 'string' &&
    ehObjeto(valor.usuario)
  );
}

export const sessaoStorage = {
  ler(): Sessao | null {
    try {
      const bruto = window.localStorage.getItem(CHAVE);
      if (!bruto) return null;
      const s: unknown = JSON.parse(bruto);
      if (!ehSessao(s) || !(new Date(s.expiraEm).getTime() > Date.now())) {
        window.localStorage.removeItem(CHAVE);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  },
  salvar(s: Sessao) {
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(s));
    } catch {}
  },
  limpar() {
    try {
      window.localStorage.removeItem(CHAVE);
    } catch {}
  },
};

const CHAVE_EMAIL = 'casa.ultimoEmail';

/** Último e-mail que entrou neste aparelho, para já vir preenchido na tela de login. Sair não apaga. */
export const emailLembrado = {
  ler(): string {
    try {
      return window.localStorage.getItem(CHAVE_EMAIL)?.trim() ?? '';
    } catch {
      return '';
    }
  },
  salvar(email: string) {
    try {
      const limpo = email.trim();
      if (limpo) window.localStorage.setItem(CHAVE_EMAIL, limpo);
      else window.localStorage.removeItem(CHAVE_EMAIL);
    } catch {}
  },
  esquecer() {
    try {
      window.localStorage.removeItem(CHAVE_EMAIL);
    } catch {}
  },
};
