import { describe, expect, it } from 'vitest';
import { mensagemDaPalavraProibida, oQueAPalavraTira } from './anuncioErrado';

describe('oQueAPalavraTira', () => {
  it('conta anúncios e preços no singular e no plural', () => {
    expect(oQueAPalavraTira({ palavra: 'vitrine', precos: 1, anuncios: ['Console Vitrine'] })).toBe(
      'tira 1 anúncio e 1 preço',
    );
    expect(oQueAPalavraTira({ palavra: 'azul', precos: 9, anuncios: ['Console Azul', 'Console Azul Vitrine'] })).toBe(
      'tira 2 anúncios e 9 preços',
    );
  });
});

describe('mensagemDaPalavraProibida', () => {
  it('diz a palavra e quantos preços saíram', () => {
    expect(mensagemDaPalavraProibida('vitrine', 1)).toBe(
      '"vitrine" virou palavra proibida e 1 preço saiu do histórico.',
    );
    expect(mensagemDaPalavraProibida('azul', 1200)).toBe(
      '"azul" virou palavra proibida e 1.200 preços saíram do histórico.',
    );
  });
});
