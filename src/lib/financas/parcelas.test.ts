import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import {
  idxDaData,
  idxParaRef,
  lerCancelamento,
  mesIdx,
  montarCancelamento,
  montarReversao,
  ordenarPorDataCompra,
  nomeComCancelamento,
  parcelasVencidasAte,
  resumoDoCancelamento,
  rotuloMes,
  somar,
  valorDaParcela,
  valorDasPrimeiras,
  valorParcelaDe,
} from './parcelas';

describe('índice de mês', () => {
  it('converte mês em índice e volta', () => {
    expect(mesIdx({ ano: 2026, mes: 1 })).toBe(2026 * 12);
    expect(idxParaRef(mesIdx({ ano: 2026, mes: 12 }))).toEqual({ ano: 2026, mes: 12 });
    expect(idxParaRef(mesIdx({ ano: 2026, mes: 12 }) + 1)).toEqual({ ano: 2027, mes: 1 });
  });

  it('lê o mês de uma data ISO e recusa texto inválido', () => {
    expect(idxDaData('2026-03-15')).toBe(mesIdx({ ano: 2026, mes: 3 }));
    expect(idxDaData('2026-03-15T10:00:00')).toBe(mesIdx({ ano: 2026, mes: 3 }));
    expect(idxDaData('15/03/2026')).toBeNull();
    expect(idxDaData('')).toBeNull();
  });

  it('mostra o ano no rótulo só quando é de outro ano', () => {
    const jan27 = mesIdx({ ano: 2027, mes: 1 });
    expect(rotuloMes(jan27, 2027)).not.toContain('/');
    expect(rotuloMes(jan27, 2026)).toMatch(/\/27$/);
  });
});

describe('valorParcelaDe', () => {
  it('trunca os centavos para baixo, como o cartão', () => {
    expect(valorParcelaDe(100, 3)).toBe(33.33);
    expect(valorParcelaDe(0.05, 2)).toBe(0.02);
    expect(valorParcelaDe(1000, 10)).toBe(100);
  });

  it('trata zero ou parcelas inválidas como à vista', () => {
    expect(valorParcelaDe(250, 0)).toBe(250);
    expect(valorParcelaDe(250, -3)).toBe(250);
  });

  it('não sofre com erro de ponto flutuante', () => {
    expect(valorParcelaDe(0.3, 1)).toBe(0.3);
    expect(somar([0.1, 0.2])).toBe(0.3);
  });
});

describe('centavos na primeira parcela', () => {
  it('a primeira leva os centavos que sobram e a soma fecha o valor da compra', () => {
    expect(valorDaParcela(100, 3, 1)).toBe(33.34);
    expect(valorDaParcela(100, 3, 2)).toBe(33.33);
    expect(valorDaParcela(100, 3, 3)).toBe(33.33);
    expect(valorDaParcela(100.05, 6, 1)).toBe(16.7);
    expect(valorDaParcela(100.05, 6, 6)).toBe(16.67);
  });

  it('divisão exata e à vista não mudam a primeira', () => {
    expect(valorDaParcela(1000, 10, 1)).toBe(100);
    expect(valorDaParcela(250, 1, 1)).toBe(250);
    expect(valorDaParcela(250, 0, 1)).toBe(250);
  });

  it('soma das primeiras parcelas inclui os centavos da primeira', () => {
    expect(valorDasPrimeiras(100, 3, 2)).toBe(66.67);
    expect(valorDasPrimeiras(100, 3, 3)).toBe(100);
    expect(valorDasPrimeiras(100, 3, 0)).toBe(0);
    expect(valorDasPrimeiras(100, 3, 5)).toBe(100);
    expect(valorDasPrimeiras(100.05, 6, 2)).toBe(33.37);
  });
});

describe('cancelamento de compra parcelada', () => {
  it('guarda o valor original na marcação e lê de volta', () => {
    const nome = nomeComCancelamento('NOTEBOOK', 2, 6, 100.05);
    expect(nome).toBe('NOTEBOOK [CANCELADA 2/6 DE 100,05]');
    expect(lerCancelamento(nome)).toEqual({ nomeBase: 'NOTEBOOK', pagas: 2, totalOriginal: 6, valorOriginal: 100.05 });
    expect(lerCancelamento('notebook [cancelada 2/6 de 1234,50]')?.valorOriginal).toBe(1234.5);
    expect(nomeComCancelamento(nome, 3, 6, 100.05)).toBe('NOTEBOOK [CANCELADA 3/6 DE 100,05]');
  });

  it('cancelar manda o que foi cobrado nas parcelas pagas, com os centavos da primeira', () => {
    const p = parcela({ nomeCompra: 'TV', valorTotal: 100, numeroTotalParcela: 3 });
    expect(montarCancelamento(p, 2, 't1', null)).toMatchObject({
      nomeProduto: 'TV [CANCELADA 2/3 DE 100,00]',
      valorProduto: 66.67,
      numeroParcelas: 2,
    });
  });

  it('reverter volta o valor exato guardado na marcação', () => {
    const p = parcela({ nomeCompra: 'NOTEBOOK', valorTotal: 100.05, numeroTotalParcela: 6 });
    const cancelada = montarCancelamento(p, 2, 't1', null);
    expect(cancelada.valorProduto).toBe(33.37);

    const depois = parcela({ nomeCompra: cancelada.nomeProduto, valorTotal: 33.37, numeroTotalParcela: 2 });
    expect(montarReversao(depois, 't1', null)).toMatchObject({
      nomeProduto: 'NOTEBOOK',
      valorProduto: 100.05,
      numeroParcelas: 6,
    });
  });

  it('marcação antiga, sem valor, refaz o total pela parcela', () => {
    const antiga = parcela({ nomeCompra: 'TV [CANCELADA 2/3]', valorTotal: 66.67, numeroTotalParcela: 2 });
    expect(montarReversao(antiga, 't1', null)?.valorProduto).toBe(100);
  });

  it('cancelar de novo uma compra já cancelada parte do valor original', () => {
    const cancelada = parcela({ nomeCompra: 'TV [CANCELADA 3/6 DE 100,05]', valorTotal: 50.04, numeroTotalParcela: 3 });
    expect(montarCancelamento(cancelada, 2, 't1', null)).toMatchObject({
      nomeProduto: 'TV [CANCELADA 2/6 DE 100,05]',
      valorProduto: 33.37,
    });
  });

  it('resumo do cancelamento separa o que foi pago do que deixa de ser cobrado', () => {
    const p = parcela({ nomeCompra: 'TV', valorTotal: 100, numeroTotalParcela: 3 });
    expect(resumoDoCancelamento(p, 1)).toEqual({
      totalOriginal: 3,
      valorOriginal: 100,
      valorParcela: 33.33,
      valorPago: 33.34,
      valorRemovido: 66.66,
    });
  });

  it('lê e escreve a marcação no nome', () => {
    const nome = nomeComCancelamento('TV', 3, 10);
    expect(nome).toBe('TV [CANCELADA 3/10]');
    expect(lerCancelamento(nome)).toEqual({ nomeBase: 'TV', pagas: 3, totalOriginal: 10, valorOriginal: null });
    expect(lerCancelamento('TV')).toBeNull();
  });

  it('não acumula a marcação ao cancelar de novo', () => {
    expect(nomeComCancelamento('TV [CANCELADA 3/10]', 2, 10)).toBe('TV [CANCELADA 2/10]');
  });

  it('conta quantas parcelas já venceram, sem passar do total', () => {
    const marco = mesIdx({ ano: 2026, mes: 3 });
    expect(parcelasVencidasAte('2026-02', 10, marco)).toBe(2);
    expect(parcelasVencidasAte('2026-03', 10, marco)).toBe(1);
    expect(parcelasVencidasAte('2026-04', 10, marco)).toBe(0);
    expect(parcelasVencidasAte('2025-02', 10, marco)).toBe(10);
    expect(parcelasVencidasAte('', 10, marco)).toBe(0);
  });

  it('cancelar deixa só as parcelas pagas e reverter volta ao original', () => {
    const p = parcela({ nomeCompra: 'TV', valorTotal: 1000, numeroTotalParcela: 10 });
    const cancelada = montarCancelamento(p, 3, 't1', null);
    expect(cancelada).toMatchObject({
      nomeProduto: 'TV [CANCELADA 3/10 DE 1000,00]',
      valorProduto: 300,
      numeroParcelas: 3,
    });

    const depois = parcela({ nomeCompra: cancelada.nomeProduto, valorTotal: 300, numeroTotalParcela: 3 });
    expect(montarReversao(depois, 't1', null)).toMatchObject({
      nomeProduto: 'TV',
      valorProduto: 1000,
      numeroParcelas: 10,
    });
    expect(montarReversao(p, 't1', null)).toBeNull();
  });

  it('cancelar e reverter mandam a fatura guardada, mesmo longe do mês da compra', () => {
    const p = parcela({ nomeCompra: 'TV', primeiraFatura: '2026-03' });
    const cancelada = parcela({ nomeCompra: 'TV [CANCELADA 3/10 DE 1000,00]', primeiraFatura: '2026-03' });
    expect(montarCancelamento(p, 3, 't1', null).primeiraFatura).toBe('2026-03');
    expect(montarReversao(cancelada, 't1', null)?.primeiraFatura).toBe('2026-03');
  });
});

describe('ordenarPorDataCompra', () => {
  it('põe a compra mais recente primeiro e, no mesmo dia, ordena pelo nome', () => {
    const lista = [
      parcela({ id: '1', nomeCompra: 'Mercado', dataCompra: '2026-03-02' }),
      parcela({ id: '2', nomeCompra: 'Farmácia', dataCompra: '2026-03-15' }),
      parcela({ id: '3', nomeCompra: 'Açougue', dataCompra: '2026-03-02' }),
      parcela({ id: '4', nomeCompra: 'TV', dataCompra: '2025-11-20' }),
    ];
    expect(ordenarPorDataCompra(lista).map((p) => p.id)).toEqual(['2', '3', '1', '4']);
    expect(lista.map((p) => p.id)).toEqual(['1', '2', '3', '4']);
  });
  it('no mesmo dia, ordena pelo nome como no dicionário: sem diferenciar acento nem caixa', () => {
    const lista = [
      parcela({ id: 'p', nomeCompra: 'Padaria', dataCompra: '2026-03-02' }),
      parcela({ id: 'o', nomeCompra: 'Ótica', dataCompra: '2026-03-02' }),
      parcela({ id: 'b', nomeCompra: 'banana', dataCompra: '2026-03-02' }),
      parcela({ id: 'a', nomeCompra: 'Abacate', dataCompra: '2026-03-02' }),
    ];
    expect(ordenarPorDataCompra(lista).map((p) => p.id)).toEqual(['a', 'b', 'o', 'p']);
  });

  it('data com hora conta pelo dia e compra sem data vai para o fim', () => {
    const lista = [
      parcela({ id: 'sem', dataCompra: '' }),
      parcela({ id: 'hora', dataCompra: '2026-03-02T10:00:00' }),
      parcela({ id: 'dia', dataCompra: '2026-03-01' }),
    ];
    expect(ordenarPorDataCompra(lista).map((p) => p.id)).toEqual(['hora', 'dia', 'sem']);
  });

  it('no mesmo dia, com e sem hora, quem desempata é o nome', () => {
    const lista = [
      parcela({ id: 'tv', nomeCompra: 'TV', dataCompra: '2026-03-02T10:00:00' }),
      parcela({ id: 'mercado', nomeCompra: 'Mercado', dataCompra: '2026-03-02' }),
    ];
    expect(ordenarPorDataCompra(lista).map((p) => p.id)).toEqual(['mercado', 'tv']);
  });
});
