import { describe, expect, it } from 'vitest';
import { ofertaDePreco, produtoMonitorado, resumoDePreco } from '../test/fabricas';
import { situacaoDoProduto } from './precos';

describe('situacaoDoProduto', () => {
  it('no alvo até o valor exato, e o alvo vale mais que a queda', () => {
    expect(situacaoDoProduto(produtoMonitorado({ precoAlvo: 900 }))).toEqual({ tipo: 'alvo', preco: 900 });
    expect(situacaoDoProduto(produtoMonitorado({ precoAlvo: 899.99, quedaPct: 20 }))).toBeNull();
  });

  it('queda a partir do percentual pedido', () => {
    expect(situacaoDoProduto(produtoMonitorado())).toEqual({ tipo: 'queda', queda: 10 });
    const acima = resumoDePreco({ ultimo: ofertaDePreco({ preco: 900.01 }) });
    expect(situacaoDoProduto(produtoMonitorado({ resumo: acima }))).toBeNull();
  });

  it('pausado, sem preço ou sem preço recente não tem situação', () => {
    const noAlvo = produtoMonitorado({ precoAlvo: 900 });
    expect(situacaoDoProduto({ ...noAlvo, ativo: false })).toBeNull();
    expect(situacaoDoProduto({ ...noAlvo, resumo: null })).toBeNull();
    expect(situacaoDoProduto({ ...noAlvo, resumo: resumoDePreco({ recente: false }) })).toBeNull();
  });

  it('sem média só o alvo conta', () => {
    const semMedia = resumoDePreco({ media30Dias: null });
    expect(situacaoDoProduto(produtoMonitorado({ resumo: semMedia }))).toBeNull();
    expect(situacaoDoProduto(produtoMonitorado({ resumo: semMedia, precoAlvo: 900 }))?.tipo).toBe('alvo');
  });
});
