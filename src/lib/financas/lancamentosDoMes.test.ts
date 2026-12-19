import { describe, expect, it } from 'vitest';
import { lancamento } from '../../test/fabricas';
import { comLancamentoPago, comLancamentoTrocado, mudaSoAPaga } from './lancamentosDoMes';

describe('mudaSoAPaga', () => {
  it('é só a marcação de paga quando o valor não vem junto', () => {
    expect(mudaSoAPaga({ paga: true })).toBe(true);
    expect(mudaSoAPaga({ paga: false, dataPagamento: '2026-03-10' })).toBe(true);
  });

  it('não é quando muda o valor ou quando a paga não vem', () => {
    expect(mudaSoAPaga({ paga: true, valor: 120 })).toBe(false);
    expect(mudaSoAPaga({ valor: 120 })).toBe(false);
    expect(mudaSoAPaga({})).toBe(false);
  });
});

describe('comLancamentoPago', () => {
  const dados = {
    renda: 500,
    lancamentos: [lancamento({ id: 'a', paga: false }), lancamento({ id: 'b', paga: false })],
  };

  it('marca só o lançamento pedido e mantém o resto dos dados', () => {
    const novo = comLancamentoPago(dados, 'b', true);
    expect(novo?.lancamentos.map((l) => l.paga)).toEqual([false, true]);
    expect(novo?.renda).toBe(500);
  });

  it('não muda os dados recebidos', () => {
    comLancamentoPago(dados, 'a', true);
    expect(dados.lancamentos[0].paga).toBe(false);
  });

  it('id que não existe deixa tudo como estava', () => {
    expect(comLancamentoPago(dados, 'x', true)?.lancamentos).toEqual(dados.lancamentos);
  });

  it('sem dados lidos continua sem dados', () => {
    expect(comLancamentoPago(null, 'a', true)).toBeNull();
  });
});

describe('comLancamentoTrocado', () => {
  it('troca o lançamento de mesmo id pelo que a API devolveu', () => {
    const dados = { lancamentos: [lancamento({ id: 'a', valor: 100 }), lancamento({ id: 'b', valor: 50 })] };
    const novo = comLancamentoTrocado(dados, lancamento({ id: 'a', valor: 130 }));
    expect(novo?.lancamentos.map((l) => l.valor)).toEqual([130, 50]);
  });

  it('sem dados lidos continua sem dados', () => {
    expect(comLancamentoTrocado(null, lancamento())).toBeNull();
  });
});
