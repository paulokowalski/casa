import { describe, expect, it } from 'vitest';
import { faixaDoDia, maiorValor, subtituloDosMaiores } from './graficosDoCartao';

describe('maiorValor', () => {
  it('acha o maior valor e nunca fica abaixo de zero', () => {
    expect(maiorValor([{ valor: 10 }, { valor: 40 }, { valor: 25 }])).toBe(40);
    expect(maiorValor([{ valor: -5 }])).toBe(0);
    expect(maiorValor([])).toBe(0);
  });
});

describe('faixaDoDia', () => {
  it('de três quartos do maior para cima é alta', () => {
    expect(faixaDoDia(75, 100)).toBe('alta');
    expect(faixaDoDia(100, 100)).toBe('alta');
  });

  it('da metade até três quartos é média', () => {
    expect(faixaDoDia(50, 100)).toBe('media');
    expect(faixaDoDia(74, 100)).toBe('media');
  });

  it('abaixo da metade é baixa', () => {
    expect(faixaDoDia(49, 100)).toBe('baixa');
    expect(faixaDoDia(0, 100)).toBe('baixa');
  });
});

describe('subtituloDosMaiores', () => {
  it('diz quanto do total os maiores gastos somam', () => {
    expect(subtituloDosMaiores(5, '42%')).toBe('Top 5 respondem por 42% do total');
  });

  it('sem gastos não tem subtítulo', () => {
    expect(subtituloDosMaiores(0, '0%')).toBeUndefined();
  });
});
