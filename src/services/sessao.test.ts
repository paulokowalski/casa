import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emailLembrado } from './sessao';

function storageFalso() {
  const dados = new Map<string, string>();
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
  };
}

describe('emailLembrado', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: storageFalso() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('começa vazio', () => {
    expect(emailLembrado.ler()).toBe('');
  });

  it('guarda o e-mail sem espaços nas pontas', () => {
    emailLembrado.salvar('  ana@exemplo.com ');
    expect(emailLembrado.ler()).toBe('ana@exemplo.com');
  });

  it('esquecer apaga o e-mail guardado', () => {
    emailLembrado.salvar('ana@exemplo.com');
    emailLembrado.esquecer();
    expect(emailLembrado.ler()).toBe('');
  });

  it('salvar vazio apaga o e-mail guardado', () => {
    emailLembrado.salvar('ana@exemplo.com');
    emailLembrado.salvar('   ');
    expect(emailLembrado.ler()).toBe('');
  });

  it('não quebra quando o navegador bloqueia o armazenamento', () => {
    const falha = () => {
      throw new Error('bloqueado');
    };
    vi.stubGlobal('window', { localStorage: { getItem: falha, setItem: falha, removeItem: falha } });
    expect(() => emailLembrado.salvar('ana@exemplo.com')).not.toThrow();
    expect(() => emailLembrado.esquecer()).not.toThrow();
    expect(emailLembrado.ler()).toBe('');
  });
});
