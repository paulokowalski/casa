import { describe, expect, it } from 'vitest';
import { ofertaDePreco, produtoMonitorado, resumoDePreco } from '../test/fabricas';
import { maisBaratoQueOPago, precoNaHora, situacaoDoProduto } from './precos';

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

describe('mais barato que o pago', () => {
  const inter = ofertaDePreco({
    preco: 95,
    fonte: 'Inter Shop',
    cashback: { precoCheio: 100, percentual: 5, valor: 5 },
  });
  const vigiado = (valorPago: number, ofertas = [ofertaDePreco()], campos: object = {}) =>
    produtoMonitorado({
      vigia: { valorPago, ate: '2026-12-31' },
      resumo: resumoDePreco({ ultimo: ofertas[0], fontes: ofertas, ...campos }),
    });

  it('na hora se paga o preço cheio, não o do cashback', () => {
    expect(precoNaHora(inter)).toBe(100);
    expect(precoNaHora(ofertaDePreco())).toBe(900);
  });

  it('a própria oferta comprada com cashback não conta como mais barata', () => {
    expect(maisBaratoQueOPago(vigiado(100, [inter]))).toBeNull();
    expect(maisBaratoQueOPago(vigiado(100.01, [inter]))).toBe(inter);
  });

  it('procura em todas as fontes a mais barata na hora', () => {
    const outra = ofertaDePreco({ preco: 98 });
    expect(maisBaratoQueOPago(vigiado(99, [inter, outra]))).toBe(outra);
    expect(maisBaratoQueOPago(vigiado(98, [inter, outra]))).toBeNull();
  });

  it('sem a lista de fontes usa a última oferta', () => {
    const ultimo = ofertaDePreco();
    expect(maisBaratoQueOPago(vigiado(901, [ultimo], { fontes: [] }))).toBe(ultimo);
  });

  it('sem vigia, pausado, sem preço ou com preço velho não compara', () => {
    const barato = vigiado(1000);
    expect(maisBaratoQueOPago(barato)).not.toBeNull();
    expect(maisBaratoQueOPago({ ...barato, vigia: null })).toBeNull();
    expect(maisBaratoQueOPago({ ...barato, ativo: false })).toBeNull();
    expect(maisBaratoQueOPago({ ...barato, resumo: null })).toBeNull();
    expect(maisBaratoQueOPago(vigiado(1000, [ofertaDePreco()], { recente: false }))).toBeNull();
  });
});
