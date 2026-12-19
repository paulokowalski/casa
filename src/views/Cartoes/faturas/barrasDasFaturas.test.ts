import { describe, expect, it } from 'vitest';
import type { FaturaDoCartao, ParcelaDaFatura } from '../../../types/cartoes';
import { alturaDaBarra, dicaDaBarra, maiorFatura, tomDaBarra, totaisPorPessoa } from './barrasDasFaturas';
import { ALTURA_BARRAS } from './apoio';
import { formatCurrency } from '../../../utils/format';

const parcela = (pessoa: string, valor: number) => ({ pessoa, valor }) as ParcelaDaFatura;

function fatura(campos: Partial<FaturaDoCartao> = {}): FaturaDoCartao {
  return { ano: 2026, mes: 3, total: 100, paga: false, dataPagamento: null, parcelas: [], ...campos };
}

describe('totaisPorPessoa', () => {
  it('soma as parcelas de cada pessoa, da maior para a menor', () => {
    const f = fatura({ parcelas: [parcela('Ana', 10), parcela('Bia', 50), parcela('Ana', 15)] });
    expect(totaisPorPessoa(f)).toEqual([
      ['Bia', 50],
      ['Ana', 25],
    ]);
  });

  it('sem fatura não há totais', () => {
    expect(totaisPorPessoa(undefined)).toEqual([]);
  });
});

describe('maiorFatura', () => {
  it('é o maior valor absoluto entre as faturas', () => {
    expect(maiorFatura([fatura({ total: 100 }), fatura({ total: -300 }), fatura({ total: 200 })])).toBe(300);
  });

  it('sem faturas ou tudo zerado vale um, para não dividir por zero', () => {
    expect(maiorFatura([])).toBe(1);
    expect(maiorFatura([fatura({ total: 0 })])).toBe(1);
  });
});

describe('alturaDaBarra', () => {
  it('a maior fatura ocupa a altura inteira e as outras ficam proporcionais', () => {
    expect(alturaDaBarra(fatura({ total: 300 }), 300)).toBe(ALTURA_BARRAS);
    expect(alturaDaBarra(fatura({ total: 150 }), 300)).toBe(ALTURA_BARRAS / 2);
  });

  it('fatura pequena ainda aparece e mês sem fatura vira um risco', () => {
    expect(alturaDaBarra(fatura({ total: 1 }), 300)).toBe(6);
    expect(alturaDaBarra(undefined, 300)).toBe(2);
  });
});

describe('dicaDaBarra', () => {
  it('mostra o valor, as parcelas e se está paga', () => {
    const f = fatura({ total: 100, paga: true, parcelas: [parcela('Ana', 100)] });
    expect(dicaDaBarra(f, 3, 2026)).toBe(`março de 2026: ${formatCurrency(100)} · 1 parcela · paga`);
  });

  it('em aberto não diz paga', () => {
    expect(dicaDaBarra(fatura(), 3, 2026)).toBe(`março de 2026: ${formatCurrency(100)} · 0 parcelas`);
  });

  it('mês sem fatura avisa', () => {
    expect(dicaDaBarra(undefined, 3, 2026)).toBe('março de 2026: sem fatura');
  });
});

describe('tomDaBarra', () => {
  it('a escolhida se destaca; as outras mostram se estão pagas', () => {
    expect(tomDaBarra(fatura({ paga: true }), true)).toBe('escolhida');
    expect(tomDaBarra(fatura({ paga: true }), false)).toBe('paga');
    expect(tomDaBarra(fatura(), false)).toBe('aberta');
  });

  it('mês sem fatura fica apagado, mesmo escolhido', () => {
    expect(tomDaBarra(undefined, true)).toBe('vazia');
  });
});
