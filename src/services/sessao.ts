import type { Sessao } from '../types/auth';
import { ehObjeto } from '../utils/chaves';

export const CHAVE_DA_SESSAO = 'casa.sessao';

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
      const bruto = window.localStorage.getItem(CHAVE_DA_SESSAO);
      if (!bruto) return null;
      const s: unknown = JSON.parse(bruto);
      if (!ehSessao(s) || !(new Date(s.expiraEm).getTime() > Date.now())) {
        window.localStorage.removeItem(CHAVE_DA_SESSAO);
        return null;
      }
      return s;
    } catch {
      return null;
    }
  },
  outroLogin(token: string): Sessao | null {
    const guardada = this.ler();
    return guardada && guardada.token !== token ? guardada : null;
  },
  salvar(s: Sessao) {
    try {
      window.localStorage.setItem(CHAVE_DA_SESSAO, JSON.stringify(s));
    } catch {}
  },
  limpar() {
    try {
      window.localStorage.removeItem(CHAVE_DA_SESSAO);
    } catch {}
  },
};

export function ehDoLoginGuardado(autorizacao: unknown): boolean {
  const guardada = sessaoStorage.ler();
  return !guardada || autorizacao === `Bearer ${guardada.token}`;
}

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
