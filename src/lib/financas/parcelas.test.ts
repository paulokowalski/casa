import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import {
  idxDaData,
  idxParaRef,
  lerCancelamento,
  mesIdx,
  montarCancelamento,
  montarReversao,
  nomeComCancelamento,
  parcelasVencidasAte,
  rotuloMes,
  somar,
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

describe('cancelamento de compra parcelada', () => {
  it('lê e escreve a marcação no nome', () => {
    const nome = nomeComCancelamento('TV', 3, 10);
    expect(nome).toBe('TV [CANCELADA 3/10]');
    expect(lerCancelamento(nome)).toEqual({ nomeBase: 'TV', pagas: 3, totalOriginal: 10 });
    expect(lerCancelamento('TV')).toBeNull();
  });

  it('não acumula a marcação ao cancelar de novo', () => {
    expect(nomeComCancelamento('TV [CANCELADA 3/10]', 2, 10)).toBe('TV [CANCELADA 2/10]');
  });

  it('conta quantas parcelas já venceram, sem passar do total', () => {
    const marco = mesIdx({ ano: 2026, mes: 3 });
    expect(parcelasVencidasAte('2026-01-15', 10, marco)).toBe(2);
    expect(parcelasVencidasAte('2026-03-15', 10, marco)).toBe(0);
    expect(parcelasVencidasAte('2025-01-15', 10, marco)).toBe(10);
    expect(parcelasVencidasAte('', 10, marco)).toBe(0);
  });

  it('cancelar deixa só as parcelas pagas e reverter volta ao original', () => {
    const p = parcela({ nomeCompra: 'TV', valorTotal: 1000, numeroTotalParcela: 10 });
    const cancelada = montarCancelamento(p, 3, 't1', null);
    expect(cancelada).toMatchObject({ nomeProduto: 'TV [CANCELADA 3/10]', valorProduto: 300, numeroParcelas: 3 });

    const depois = parcela({ nomeCompra: cancelada.nomeProduto, valorTotal: 300, numeroTotalParcela: 3 });
    expect(montarReversao(depois, 't1', null)).toMatchObject({
      nomeProduto: 'TV',
      valorProduto: 1000,
      numeroParcelas: 10,
    });
    expect(montarReversao(p, 't1', null)).toBeNull();
  });
});
