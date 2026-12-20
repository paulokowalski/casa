import { describe, expect, it } from 'vitest';
import { chavesDe, ehChaveDe, ehObjeto, valorSimples } from './chaves';

const ROTULOS = { ADMIN: 'Administrador', USUARIO: 'Usuário' } as const;

describe('ehChaveDe', () => {
  it('aceita uma chave do registro', () => {
    expect(ehChaveDe(ROTULOS, 'ADMIN')).toBe(true);
  });

  it('recusa valor fora do registro, vazio ou com outra caixa', () => {
    expect(ehChaveDe(ROTULOS, 'DONO')).toBe(false);
    expect(ehChaveDe(ROTULOS, '')).toBe(false);
    expect(ehChaveDe(ROTULOS, 'admin')).toBe(false);
  });

  it('não aceita o que vem do protótipo do objeto', () => {
    expect(ehChaveDe(ROTULOS, 'toString')).toBe(false);
    expect(ehChaveDe(ROTULOS, '__proto__')).toBe(false);
  });
});

describe('chavesDe', () => {
  it('lista as chaves na ordem em que foram escritas', () => {
    expect(chavesDe(ROTULOS)).toEqual(['ADMIN', 'USUARIO']);
  });

  it('registro vazio não tem chaves', () => {
    expect(chavesDe({})).toEqual([]);
  });
});

describe('ehObjeto', () => {
  it('aceita objeto comum', () => {
    expect(ehObjeto({})).toBe(true);
    expect(ehObjeto({ a: 1 })).toBe(true);
  });

  it('recusa nulo, lista, texto, número e indefinido', () => {
    [null, [], 'texto', 1, undefined].forEach((valor) => expect(ehObjeto(valor)).toBe(false));
  });
});

describe('valorSimples', () => {
  it('devolve texto e número do campo', () => {
    expect(valorSimples({ nome: 'Luz', valor: 10 }, 'nome')).toBe('Luz');
    expect(valorSimples({ nome: 'Luz', valor: 0 }, 'valor')).toBe(0);
  });

  it('campo que falta, nulo, booleano ou objeto não aparece', () => {
    const linha = { nulo: null, sim: true, junto: { a: 1 } };
    ['falta', 'nulo', 'sim', 'junto'].forEach((campo) => expect(valorSimples(linha, campo)).toBeNull());
  });

  it('linha que não é objeto não tem campo', () => {
    expect(valorSimples('texto', 'length')).toBeNull();
    expect(valorSimples(null, 'nome')).toBeNull();
  });
});
