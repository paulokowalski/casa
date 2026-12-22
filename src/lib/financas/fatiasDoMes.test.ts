import { describe, expect, it } from 'vitest';
import { fatiasDoMes } from './fatiasDoMes';

const visao = (contasMes: number, cartaoMes: number, sobra: number | null) => ({ contasMes, cartaoMes, sobra });

describe('fatiasDoMes', () => {
  it('divide a renda em contas, cartão e sobra', () => {
    expect(fatiasDoMes(visao(500, 300, 200))).toEqual([
      { id: 'contas', valor: 500, percentual: 50 },
      { id: 'cartao', valor: 300, percentual: 30 },
      { id: 'sobra', valor: 200, percentual: 20 },
    ]);
  });

  it('sem renda informada divide só o que sai', () => {
    expect(fatiasDoMes(visao(300, 100, null))).toEqual([
      { id: 'contas', valor: 300, percentual: 75 },
      { id: 'cartao', valor: 100, percentual: 25 },
    ]);
  });

  it('com o mês no vermelho não mostra a sobra na barra', () => {
    expect(fatiasDoMes(visao(300, 100, -50)).map((f) => f.id)).toEqual(['contas', 'cartao']);
  });

  it('valores zerados não viram fatia', () => {
    expect(fatiasDoMes(visao(0, 100, 0))).toEqual([{ id: 'cartao', valor: 100, percentual: 100 }]);
  });

  it('mês sem gasto nem renda, ou ainda sem dados, não tem fatias', () => {
    expect(fatiasDoMes(visao(0, 0, null))).toEqual([]);
    expect(fatiasDoMes(null)).toEqual([]);
  });
});
