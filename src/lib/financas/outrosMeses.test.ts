import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import type { CompraRegistro } from '../../types/financas';
import { comprasDeOutrosMeses, resumoDeOutrosMeses } from './outrosMeses';

const compra = (campos: Partial<CompraRegistro>): CompraRegistro => ({
  id: 'c1',
  nomeProduto: 'CAFÉ TESTE',
  valorProduto: 300,
  dataCompra: '2026-01-10',
  primeiraFatura: '2026-02',
  numeroParcelas: 3,
  nomePessoaCompra: 'FULANO TESTE',
  nomeCartao: 'CARTAO TESTE',
  ...campos,
});

describe('comprasDeOutrosMeses', () => {
  it('acha pelo nome, sem diferença de acento, maiúscula ou espaços nas pontas', () => {
    const cafe = compra({});
    expect(comprasDeOutrosMeses([cafe, compra({ id: 'c2', nomeProduto: 'LIVRO' })], [], ' cafe ')).toEqual([cafe]);
  });

  it('não procura antes de duas letras', () => {
    expect(comprasDeOutrosMeses([compra({})], [], '')).toEqual([]);
    expect(comprasDeOutrosMeses([compra({})], [], '   ')).toEqual([]);
    expect(comprasDeOutrosMeses([compra({})], [], ' c ')).toEqual([]);
    expect(comprasDeOutrosMeses([compra({})], [], 'ca')).toHaveLength(1);
  });

  it('não repete a compra que tem parcela no mês aberto', () => {
    const outra = compra({ id: 'c2' });
    expect(comprasDeOutrosMeses([compra({}), outra], [parcela({ id: 'c1' })], 'cafe')).toEqual([outra]);
  });

  it('põe a compra mais recente primeiro, sem mudar a lista recebida', () => {
    const antiga = compra({ id: 'c1', dataCompra: '2025-12-31' });
    const nova = compra({ id: 'c2', dataCompra: '2026-01-01' });
    const registros = [antiga, nova];
    expect(comprasDeOutrosMeses(registros, [], 'cafe')).toEqual([nova, antiga]);
    expect(registros).toEqual([antiga, nova]);
  });

  it('não procura pelo cartão nem pela marca de cancelamento', () => {
    const cancelada = compra({ nomeProduto: 'SOFA TESTE [CANCELADA 2/10]' });
    expect(comprasDeOutrosMeses([cancelada], [], 'cancelada')).toEqual([]);
    expect(comprasDeOutrosMeses([cancelada], [], 'cartao')).toEqual([]);
    expect(comprasDeOutrosMeses([cancelada], [], 'sofa')).toEqual([cancelada]);
  });
});

describe('resumoDeOutrosMeses', () => {
  const compras = (quantidade: number) => Array.from({ length: quantidade }, (_, i) => compra({ id: `c${i + 1}` }));

  it('até 20 compras, mostra todas e não fala em corte', () => {
    for (const quantidade of [1, 19, 20]) {
      const lista = compras(quantidade);
      expect(resumoDeOutrosMeses(lista)).toEqual({
        titulo: `Em outros meses (${quantidade})`,
        aviso: undefined,
        visiveis: lista,
      });
    }
  });

  it('com 21, mostra as 20 primeiras, avisa e mantém o total no título', () => {
    const lista = compras(21);
    expect(resumoDeOutrosMeses(lista)).toEqual({
      titulo: 'Em outros meses (21)',
      aviso: 'Mostrando as 20 mais recentes',
      visiveis: lista.slice(0, 20),
    });
  });
});
