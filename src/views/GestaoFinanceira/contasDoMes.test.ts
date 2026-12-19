import { describe, expect, it } from 'vitest';
import type { LinhaConta } from '../../lib/financas/visaoMensal';
import { formatCurrency } from '../../utils/format';
import { filtrosDasContas, subtituloDasContas, vencimentoCurto } from './contas';

const linha = (paga: boolean) => ({ paga }) as LinhaConta;

describe('filtrosDasContas', () => {
  it('conta as contas a pagar e as pagas nos filtros', () => {
    expect(filtrosDasContas([linha(false), linha(false), linha(true)])).toEqual([
      { id: 'todas', rotulo: 'Todas' },
      { id: 'pagar', rotulo: 'A pagar (2)' },
      { id: 'pagas', rotulo: 'Pagas (1)' },
      { id: 'recorrentes', rotulo: 'Todo mês' },
      { id: 'parceladas', rotulo: 'Parceladas' },
    ]);
  });

  it('sem contas os contadores ficam em zero', () => {
    const rotulos = filtrosDasContas([]).map((f) => f.rotulo);
    expect(rotulos).toContain('A pagar (0)');
    expect(rotulos).toContain('Pagas (0)');
  });
});

describe('subtituloDasContas', () => {
  it('conta as contas, avisa da fatura e mostra o que falta pagar', () => {
    expect(subtituloDasContas({ qtdContas: 3, cartaoMes: 500, aPagar: 200 })).toBe(
      `3 contas + fatura do cartão · ${formatCurrency(200)} a pagar`,
    );
  });

  it('uma conta fica no singular e sem fatura não fala do cartão', () => {
    expect(subtituloDasContas({ qtdContas: 1, cartaoMes: 0, aPagar: 0 })).toBe(
      `1 conta · ${formatCurrency(0)} a pagar`,
    );
  });

  it('sem a visão do mês não tem subtítulo', () => {
    expect(subtituloDasContas(null)).toBeUndefined();
  });
});

describe('vencimentoCurto', () => {
  it('mostra dia e mês, ou um traço sem vencimento', () => {
    expect(vencimentoCurto('2026-03-10')).toBe('10/03');
    expect(vencimentoCurto(null)).toBe('—');
  });
});
