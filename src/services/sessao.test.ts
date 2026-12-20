import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emailLembrado, sessaoStorage } from './sessao';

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

describe('sessaoStorage.ler', () => {
  const usuario = { id: 1, nome: 'Ana', email: 'ana@exemplo.com', papel: 'USUARIO' };
  let local: ReturnType<typeof storageFalso>;
  const guardar = (valor: unknown) => local.setItem('casa.sessao', JSON.stringify(valor));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-08T12:00:00Z'));
    local = storageFalso();
    vi.stubGlobal('window', { localStorage: local });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('devolve a sessão guardada que ainda vale', () => {
    const sessao = { token: 'abc', expiraEm: '2027-03-09T12:00:00Z', usuario };
    guardar(sessao);
    expect(sessaoStorage.ler()).toEqual(sessao);
  });

  it('sessão vencida é apagada', () => {
    guardar({ token: 'abc', expiraEm: '2027-03-08T11:59:00Z', usuario });
    expect(sessaoStorage.ler()).toBeNull();
    expect(local.getItem('casa.sessao')).toBeNull();
  });

  it('sem nada guardado ou com texto quebrado não há sessão', () => {
    expect(sessaoStorage.ler()).toBeNull();
    local.setItem('casa.sessao', '{quebrado');
    expect(sessaoStorage.ler()).toBeNull();
  });

  it('formato errado é apagado em vez de virar sessão', () => {
    const errados = [
      { token: 123, expiraEm: '2027-03-09T12:00:00Z', usuario },
      { token: 'abc', expiraEm: '2027-03-09T12:00:00Z' },
      { token: 'abc', expiraEm: '2027-03-09T12:00:00Z', usuario: 'Ana' },
      { token: 'abc', expiraEm: 'amanhã', usuario },
      ['abc'],
      'abc',
    ];
    errados.forEach((errado) => {
      guardar(errado);
      expect(sessaoStorage.ler()).toBeNull();
      expect(local.getItem('casa.sessao')).toBeNull();
    });
  });
});
