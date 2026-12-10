import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { categoriaDe, composicaoDoMes, ehUltimaParcela, filtrarTransacoes, temParcelas } from './transacoes';

const avista = (campos = {}) => parcela({ numeroParcela: 1, numeroTotalParcela: 1, ...campos });

describe('categoriaDe', () => {
  it('ignora espaços e caixa, e dá nome a quem não tem categoria', () => {
    expect(categoriaDe(parcela({ categoria: ' mercado ' }))).toBe('MERCADO');
    expect(categoriaDe(parcela({ categoria: undefined }))).toBe('SEM CATEGORIA');
  });
});

describe('ehUltimaParcela e temParcelas', () => {
  it('à vista não é última parcela nem tem parcelas; cancelada continua tendo', () => {
    expect(ehUltimaParcela(avista())).toBe(false);
    expect(ehUltimaParcela(parcela({ numeroParcela: 10, numeroTotalParcela: 10 }))).toBe(true);
    expect(temParcelas(avista())).toBe(false);
    expect(temParcelas(avista({ nomeCompra: 'TV [CANCELADA 1/6 DE 600,00]' }))).toBe(true);
  });
});

describe('filtrarTransacoes', () => {
  const lista = [
    avista({ id: 'a', nomeCompra: 'Padaria', categoria: 'Mercado ' }),
    parcela({ id: 'b', nomeCompra: 'TV', numeroParcela: 10, numeroTotalParcela: 10, categoria: 'Casa' }),
    avista({ id: 'c', nomeCompra: 'Estorno loja', valorParcela: -50 }),
    parcela({ id: 'd', nomeCompra: 'Sofá [CANCELADA 2/6 DE 600,00]', numeroParcela: 2, numeroTotalParcela: 2 }),
  ];
  const ids = (f: Parameters<typeof filtrarTransacoes>[1]) => filtrarTransacoes(lista, f).map((p) => p.id);

  it('sem filtros devolve tudo', () => expect(ids({})).toEqual(['a', 'b', 'c', 'd']));
  it('busca no nome, sem diferenciar caixa', () => expect(ids({ busca: ' tv ' })).toEqual(['b']));
  it('busca sem diferenciar acento, nos dois sentidos', () => {
    expect(ids({ busca: 'sofa' })).toEqual(['d']);
    expect(ids({ busca: 'PADARÍA' })).toEqual(['a']);
  });
  it('categoria com espaço sobrando ainda filtra', () => expect(ids({ categoria: 'MERCADO' })).toEqual(['a']));
  it('filtros rápidos', () => {
    expect(ids({ rapidos: ['parceladas'] })).toEqual(['b', 'd']);
    expect(ids({ rapidos: ['ultima'] })).toEqual(['b', 'd']);
    expect(ids({ rapidos: ['canceladas'] })).toEqual(['d']);
    expect(ids({ rapidos: ['estornos'] })).toEqual(['c']);
    expect(ids({ rapidos: ['parceladas', 'canceladas'] })).toEqual(['d']);
  });
});

describe('composicaoDoMes', () => {
  it('separa à vista e parcelado, com estorno e centavos fechados', () => {
    const c = composicaoDoMes([
      avista({ valorParcela: 0.1 }),
      avista({ valorParcela: 0.2 }),
      avista({ valorParcela: -0.05 }),
      parcela({ valorParcela: 16.7 }),
    ]);
    expect(c).toEqual({ total: 16.95, aVista: 0.25, qtdAVista: 3, parcelado: 16.7, qtdParcelas: 1 });
  });

  it('mês vazio dá zero', () => {
    expect(composicaoDoMes([])).toEqual({ total: 0, aVista: 0, qtdAVista: 0, parcelado: 0, qtdParcelas: 0 });
  });
});
