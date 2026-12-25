import { describe, expect, it } from 'vitest';
import {
  brl,
  destaqueProduto,
  detalheDoPausado,
  fichaDoProduto,
  idDoCartao,
  regraAlerta,
  rodapeDaMedia,
} from './apoio';
import { formatCurrency } from '../../utils/format';
import { ofertaDePreco, produtoMonitorado as produto, resumoDePreco as resumo } from '../../test/fabricas';

const oferta = (preco: number) => ofertaDePreco({ preco });

describe('brl', () => {
  it('sem centavos no valor inteiro e com centavos no quebrado', () => {
    expect(brl(1500)).toBe(formatCurrency(1500, true));
    expect(brl(1500.9)).toBe(formatCurrency(1500.9));
    expect(brl(1500.9)).toContain('1.500,90');
  });
});

describe('regraAlerta', () => {
  it('com e sem preço-alvo', () => {
    expect(regraAlerta(produto())).toBe('Avisa ao ficar 10% abaixo da média');
    expect(regraAlerta(produto({ precoAlvo: 800 }))).toBe(`Avisa ao chegar a ${brl(800)} ou ficar 10% abaixo da média`);
  });
});

describe('idDoCartao', () => {
  it('é o mesmo alvo do destaque', () => {
    expect(idDoCartao(3)).toBe('produto-3');
    expect(destaqueProduto(produto({ precoAlvo: 900 }))?.alvo).toBe(idDoCartao(3));
  });
});

describe('destaqueProduto', () => {
  it('sem buscas não destaca', () => {
    expect(destaqueProduto(produto({ resumo: null, precoAlvo: 5000 }))).toBeNull();
  });

  it('no alvo, inclusive no valor exato', () => {
    expect(destaqueProduto(produto({ precoAlvo: 900 }))).toEqual({
      alvo: 'produto-3',
      nome: 'Console',
      situacao: `no alvo: ${brl(900)}`,
      tom: 'success',
    });
  });

  it('abaixo da média de 30 dias no limite exato da queda', () => {
    expect(destaqueProduto(produto({ precoAlvo: 500 }))).toEqual({
      alvo: 'produto-3',
      nome: 'Console',
      situacao: '10% abaixo da média',
      tom: 'info',
    });
  });

  it('queda menor que a pedida não destaca', () => {
    expect(destaqueProduto(produto({ quedaPct: 20 }))).toBeNull();
  });

  it('preço que já não é recente não destaca, nem no alvo nem na queda', () => {
    const antigo = resumo({ recente: false });
    expect(destaqueProduto(produto({ precoAlvo: 900, resumo: antigo }))).toBeNull();
    expect(destaqueProduto(produto({ resumo: antigo }))).toBeNull();
  });

  it('sem média de 30 dias só o alvo destaca', () => {
    expect(destaqueProduto(produto({ resumo: resumo({ media30Dias: null }) }))).toBeNull();
  });
});

describe('fichaDoProduto', () => {
  it('listas vazias e sem preço mínimo', () => {
    expect(fichaDoProduto(produto())).toEqual([
      ['Pesquisa', 'console x'],
      ['Precisa ter', 'qualquer anúncio'],
      ['Não pode ter', '—'],
      ['Ignora abaixo de', '—'],
    ]);
  });

  it('listas preenchidas e preço mínimo', () => {
    expect(
      fichaDoProduto(produto({ deveConter: ['a', 'b|c'], naoConter: ['usado'], precoMinimo: 300 })).slice(1),
    ).toEqual([
      ['Precisa ter', 'a, b|c'],
      ['Não pode ter', 'usado'],
      ['Ignora abaixo de', brl(300)],
    ]);
  });
});

describe('rodapeDaMedia', () => {
  it('sem média diz quantas buscas faltam para ela valer', () => {
    expect(rodapeDaMedia(resumo({ media30Dias: null, buscasDaMedia: 7, buscas: 40 }), 8)).toBe(
      'ainda sem média: 7 de 8 buscas',
    );
    expect(rodapeDaMedia(resumo({ media30Dias: null, buscasDaMedia: 0 }), 8)).toBe('ainda sem média: 0 de 8 buscas');
  });

  it('abaixo e acima da média, com vírgula', () => {
    expect(rodapeDaMedia(resumo(), 8)).toBe('agora -10,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1125) }), 8)).toBe('agora +12,5% · 12 buscas');
  });

  it('igual à média fica sem sinal', () => {
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1000) }), 8)).toBe('agora 0,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(999.6) }), 8)).toBe('agora 0,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1000.4) }), 8)).toBe('agora 0,0% · 12 buscas');
  });

  it('sem preço recente não compara o preço antigo com a média', () => {
    expect(rodapeDaMedia(resumo({ recente: false }), 8)).toBe('12 buscas');
  });
});

describe('detalheDoPausado', () => {
  it('sem buscas e sem alvo', () => {
    expect(detalheDoPausado(produto({ resumo: null }))).toBe('sem buscas');
  });

  it('com buscas e alvo', () => {
    expect(detalheDoPausado(produto({ precoAlvo: 800 }))).toBe(
      `último ${brl(900)} · menor ${brl(850)} · alvo ${brl(800)}`,
    );
  });
});
