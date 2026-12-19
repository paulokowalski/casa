import { describe, expect, it } from 'vitest';
import type { DominioPihole } from '../../../types/pihole';
import {
  acaoDoDominio,
  dominiosVisiveis,
  formaDoDominio,
  novoDominio,
  rotuloDaAcao,
  textosDaRegra,
  tipoDoDominio,
} from './dominiosDoPihole';

function dominio(campos: Partial<DominioPihole> = {}): DominioPihole {
  return {
    id: 1,
    dominio: 'ads.exemplo.com',
    tipo: 'BLOQUEADO',
    forma: 'EXATO',
    comentario: null,
    ativo: true,
    grupos: [0],
    adicionadoEm: null,
    alteradoEm: null,
    ...campos,
  };
}

describe('dominiosVisiveis', () => {
  it('esconde os que estão sendo excluídos e ordena por tipo e nome', () => {
    const lista = [
      dominio({ id: 1, dominio: 'zeta.com', tipo: 'PERMITIDO' }),
      dominio({ id: 2, dominio: 'beta.com' }),
      dominio({ id: 3, dominio: 'alfa.com' }),
      dominio({ id: 4, dominio: 'ácaro.com', tipo: 'PERMITIDO' }),
    ];
    expect(dominiosVisiveis(lista, new Set(['2'])).map((d) => d.id)).toStrictEqual([3, 4, 1]);
  });

  it('não muda a lista recebida e devolve vazio sem domínios', () => {
    const lista = [dominio({ id: 2, dominio: 'b.com' }), dominio({ id: 1, dominio: 'a.com' })];
    dominiosVisiveis(lista, new Set());
    expect(lista.map((d) => d.id)).toStrictEqual([2, 1]);
    expect(dominiosVisiveis([], new Set())).toStrictEqual([]);
  });
});

describe('novoDominio', () => {
  it('tira os espaços e deixa o comentário vazio de fora', () => {
    expect(novoDominio('  ads.com ', 'BLOQUEADO', 'EXATO', '  ')).toStrictEqual({
      dominio: 'ads.com',
      tipo: 'BLOQUEADO',
      forma: 'EXATO',
      comentario: undefined,
    });
    expect(novoDominio('x.com', 'PERMITIDO', 'REGEX', ' do banco ')?.comentario).toBe('do banco');
  });

  it('domínio em branco não vira pedido', () => {
    expect(novoDominio('   ', 'BLOQUEADO', 'EXATO', 'nada')).toBeNull();
  });
});

describe('acaoDoDominio e rotuloDaAcao', () => {
  it('diz se o domínio é permitido ou bloqueado', () => {
    expect(acaoDoDominio('PERMITIDO')).toBe('permitido');
    expect(acaoDoDominio('BLOQUEADO')).toBe('bloqueado');
  });

  it('marca quando é regex', () => {
    expect(rotuloDaAcao(dominio({ forma: 'REGEX' }))).toBe('bloqueado (regex)');
    expect(rotuloDaAcao(dominio({ tipo: 'PERMITIDO' }))).toBe('permitido');
  });
});

describe('tipoDoDominio e formaDoDominio', () => {
  it('lê o valor do campo e cai no padrão quando não reconhece', () => {
    expect(tipoDoDominio('PERMITIDO')).toBe('PERMITIDO');
    expect(tipoDoDominio('BLOQUEADO')).toBe('BLOQUEADO');
    expect(tipoDoDominio('outro')).toBe('BLOQUEADO');
    expect(formaDoDominio('REGEX')).toBe('REGEX');
    expect(formaDoDominio('outro')).toBe('EXATO');
  });
});

describe('textosDaRegra', () => {
  it('permitir avisa que o domínio deixa de ser bloqueado', () => {
    expect(textosDaRegra({ dominio: 'banco.com', tipo: 'PERMITIDO' })).toStrictEqual({
      titulo: 'Permitir o domínio?',
      descricao: 'banco.com deixa de ser bloqueado em todos os aparelhos da casa.',
      botao: 'Permitir',
    });
  });

  it('bloquear ensina onde desfazer', () => {
    expect(textosDaRegra({ dominio: 'ads.com', tipo: 'BLOQUEADO' })).toStrictEqual({
      titulo: 'Bloquear o domínio?',
      descricao:
        'ads.com passa a ser bloqueado em todos os aparelhos da casa. Se algo parar de funcionar, remova em "Bloquear e permitir".',
      botao: 'Bloquear',
    });
  });

  it('sem regra aberta mantém o texto de bloqueio, sem domínio', () => {
    expect(textosDaRegra(null).titulo).toBe('Bloquear o domínio?');
    expect(textosDaRegra(null).descricao.startsWith(' passa a ser bloqueado')).toBe(true);
  });
});
