import { describe, expect, it } from 'vitest';
import type { ListaPihole } from '../../../types/pihole';
import { descricaoDaLista, dominiosNasListasAtivas, novaLista, tipoDaLista } from './listasDoPihole';

function lista(campos: Partial<ListaPihole> = {}): ListaPihole {
  return {
    id: 1,
    endereco: 'https://exemplo.com/lista.txt',
    tipo: 'BLOQUEIO',
    comentario: null,
    ativa: true,
    grupos: [],
    dominios: 100,
    dominiosInvalidos: 0,
    situacao: 'ATUALIZADA',
    adicionadaEm: null,
    baixadaEm: null,
    ...campos,
  };
}

describe('dominiosNasListasAtivas', () => {
  it('soma só as listas de bloqueio ativas', () => {
    const listas = [
      lista({ dominios: 100 }),
      lista({ dominios: 50 }),
      lista({ dominios: 30, ativa: false }),
      lista({ dominios: 20, tipo: 'PERMISSAO' }),
    ];
    expect(dominiosNasListasAtivas(listas)).toBe(150);
  });

  it('sem listas é zero', () => {
    expect(dominiosNasListasAtivas([lista({ ativa: false })])).toBe(0);
  });
});

describe('novaLista', () => {
  it('tira os espaços do endereço e do comentário', () => {
    expect(novaLista('  https://a.com/l.txt ', 'PERMISSAO', ' minha ')).toEqual({
      endereco: 'https://a.com/l.txt',
      tipo: 'PERMISSAO',
      comentario: 'minha',
    });
  });

  it('comentário vazio não vai', () => {
    expect(novaLista('https://a.com/l.txt', 'BLOQUEIO', '  ')).toStrictEqual({
      endereco: 'https://a.com/l.txt',
      tipo: 'BLOQUEIO',
      comentario: undefined,
    });
  });

  it('sem endereço não há lista para adicionar', () => {
    expect(novaLista('   ', 'BLOQUEIO', 'x')).toBeNull();
  });
});

describe('descricaoDaLista', () => {
  it('lista de permissão avisa que permite, junto do comentário', () => {
    expect(descricaoDaLista(lista({ tipo: 'PERMISSAO', comentario: 'bancos' }))).toBe('Permite · bancos');
  });

  it('lista de bloqueio mostra só o comentário, ou nada', () => {
    expect(descricaoDaLista(lista({ comentario: 'anúncios' }))).toBe('anúncios');
    expect(descricaoDaLista(lista())).toBe('');
  });
});

describe('tipoDaLista', () => {
  it('reconhece permissão e trata o resto como bloqueio', () => {
    expect(tipoDaLista('PERMISSAO')).toBe('PERMISSAO');
    expect(tipoDaLista('BLOQUEIO')).toBe('BLOQUEIO');
    expect(tipoDaLista('outro')).toBe('BLOQUEIO');
  });
});
