import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiErrorMessage } from '../services/api';
import { authService } from '../services/auth';
import { avisoDaSaida, expirarSessao, sairDoSistema } from '../services/saida';
import { CHAVE_DA_SESSAO, EVENTO_SESSAO_EXPIRADA, sessaoStorage } from '../services/sessao';
import type { Sessao, Usuario } from '../types/auth';

interface AuthContextValue {
  usuario: Usuario | null;
  isAdmin: boolean;
  aviso: string | null;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
  trocarSenha: (atual: string, nova: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [sessao, setSessao] = useState<Sessao | null>(() => sessaoStorage.ler());
  const [aviso, setAviso] = useState<string | null>(null);

  const encerrar = useCallback((motivo: string | null) => {
    sessaoStorage.limpar();
    setSessao(null);
    setAviso(motivo);
  }, []);

  useEffect(() => {
    const aoExpirar = () => expirarSessao({ fecharFotos: authService.fecharFotos, encerrar });
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, [encerrar]);

  useEffect(() => {
    const acompanharAparelho = () => {
      const guardada = sessaoStorage.ler();
      if (guardada?.token === sessao?.token) return;
      if (guardada) setSessao(guardada);
      else encerrar(avisoDaSaida(sessao, Date.now()));
    };
    const aoGuardar = (e: StorageEvent) => {
      if (e.key === null || e.key === CHAVE_DA_SESSAO) acompanharAparelho();
    };
    const aoVoltar = () => {
      if (!document.hidden) acompanharAparelho();
    };
    window.addEventListener('storage', aoGuardar);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.removeEventListener('storage', aoGuardar);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [sessao, encerrar]);

  useEffect(() => {
    const perguntou = sessaoStorage.ler()?.token;
    if (!perguntou) return;
    authService
      .me()
      .then((usuario) => {
        const atual = sessaoStorage.ler();
        if (atual?.token !== perguntou) return;
        const atualizada = { ...atual, usuario };
        sessaoStorage.salvar(atualizada);
        setSessao(atualizada);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sessao) return;
    const restante = new Date(sessao.expiraEm).getTime() - Date.now();
    const aoVencer = () => {
      const outra = sessaoStorage.outroLogin(sessao.token);
      if (outra) setSessao(outra);
      else expirarSessao({ fecharFotos: authService.fecharFotos, encerrar });
    };
    const timer = window.setTimeout(aoVencer, Math.max(restante, 0));
    return () => window.clearTimeout(timer);
  }, [sessao, encerrar]);

  const entrar = useCallback(async (email: string, senha: string) => {
    try {
      const nova = await authService.login(email.trim(), senha);
      sessaoStorage.salvar(nova);
      setAviso(null);
      setSessao(nova);
    } catch (error) {
      throw new Error(apiErrorMessage(error, 'Não foi possível entrar. Tente de novo.'), { cause: error });
    }
  }, []);

  const sair = useCallback(() => sairDoSistema({ fecharFotos: authService.fecharFotos, encerrar }), [encerrar]);

  const trocarSenha = useCallback(async (atual: string, nova: string) => {
    const renovada = await authService.trocarSenha(atual, nova);
    sessaoStorage.salvar(renovada);
    setSessao(renovada);
    authService.abrirFotos();
  }, []);

  const value = useMemo(
    () => ({
      usuario: sessao?.usuario ?? null,
      isAdmin: sessao?.usuario.papel === 'ADMIN',
      aviso,
      entrar,
      sair,
      trocarSenha,
    }),
    [sessao, aviso, entrar, sair, trocarSenha],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}

export function useUsuario(): Usuario & { isAdmin: boolean } {
  const { usuario, isAdmin } = useAuth();
  if (!usuario) throw new Error('useUsuario requer login');
  return { ...usuario, isAdmin };
}
