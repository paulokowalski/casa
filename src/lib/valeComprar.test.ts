import { describe, expect, it } from 'vitest';
import { fraseDaResposta, valeComprar } from './valeComprar';
import type { FaixaDePrecos } from '../types/passagens';
import { formatCurrency } from '../utils/format';

const faixa = (campos: Partial<FaixaDePrecos> = {}): FaixaDePrecos => ({
  menor: 800,
  maior: 1400,
  media: 1000,
  dias: 30,
  ...campos,
});

const resposta = (agora: number | null, campos: Partial<FaixaDePrecos> = {}, precoAlvo: number | null = null) =>
  valeComprar({ precoAlvo, trintaDias: faixa(campos) }, agora);

describe('valeComprar', () => {
  it('sem preço de agora não responde, nem com alvo', () => {
    expect(resposta(null)).toBeNull();
    expect(resposta(null, {}, 5000)).toBeNull();
  });

  it('no alvo vale antes de tudo, inclusive no valor exato', () => {
    expect(resposta(1300, {}, 1300)).toBe('alvo');
    expect(resposta(1301, {}, 1300)).toBe('caro');
    expect(resposta(900, { dias: 2 }, 900)).toBe('alvo');
    expect(resposta(900, { menor: 900, maior: 910 }, 900)).toBe('alvo');
    expect(valeComprar({ precoAlvo: 900, trintaDias: null }, 900)).toBe('alvo');
  });

  it('com menos de 7 dias de preços ainda não há base', () => {
    expect(resposta(800, { dias: 6 })).toBe('semBase');
    expect(resposta(800, { dias: 7 })).toBe('menor');
    expect(valeComprar({ precoAlvo: null, trintaDias: null }, 900)).toBe('semBase');
  });

  it('estável quando o maior fica a menos de 10% do menor', () => {
    expect(resposta(1000, { menor: 1000, maior: 1099, media: 1050 })).toBe('estavel');
    expect(resposta(1000, { menor: 1000, maior: 1100, media: 1050 })).toBe('menor');
    expect(resposta(1000, { menor: 1000, maior: 1000, media: 1000 })).toBe('estavel');
  });

  it('perto do menor até 5% acima dele, mesmo quando também está abaixo da média', () => {
    expect(resposta(840)).toBe('menor');
    expect(resposta(841)).toBe('bom');
    expect(resposta(700)).toBe('menor');
  });

  it('bom e caro a partir de 10% de distância da média', () => {
    expect(resposta(900)).toBe('bom');
    expect(resposta(901)).toBe('normal');
    expect(resposta(1099)).toBe('normal');
    expect(resposta(1100)).toBe('caro');
  });

  it('com centavos, o limite exato de cada faixa continua valendo', () => {
    expect(resposta(16.17, { menor: 15.4, maior: 30, media: 20 })).toBe('menor');
    expect(resposta(16.18, { menor: 15.4, maior: 30, media: 20 })).toBe('bom');
    expect(resposta(9.18, { menor: 5, maior: 30, media: 10.2 })).toBe('bom');
    expect(resposta(9.19, { menor: 5, maior: 30, media: 10.2 })).toBe('normal');
    expect(resposta(16.06, { menor: 5, maior: 30, media: 14.6 })).toBe('caro');
    expect(resposta(16.05, { menor: 5, maior: 30, media: 14.6 })).toBe('normal');
    expect(resposta(16.06, { menor: 14.6, maior: 16.05, media: 15 })).toBe('estavel');
    expect(resposta(16.06, { menor: 14.6, maior: 16.06, media: 15 })).toBe('normal');
  });
});

describe('fraseDaResposta', () => {
  const reais = (v: number) => formatCurrency(v, Number.isInteger(v)).replace(/\u00a0/g, ' ');
  const frase = (agora: number, trintaDias: FaixaDePrecos | null) => fraseDaResposta(agora, trintaDias, reais);

  it('traz o preço e a faixa de 30 dias no formato de quem chama', () => {
    expect(frase(920.5, faixa({ menor: 880 }))).toBe(
      'R$ 920,50; em 30 dias, o melhor preço do dia foi de R$ 880 a R$ 1.400.',
    );
  });

  it('preço que não mudou não vira faixa de um valor a ele mesmo', () => {
    expect(frase(900, faixa({ menor: 900, maior: 900 }))).toBe(
      'R$ 900; em 30 dias, o melhor preço do dia foi sempre R$ 900.',
    );
  });

  it('com poucos dias diz quantos já tem, sem prometer uma faixa', () => {
    expect(frase(900, faixa({ dias: 6 }))).toBe('R$ 900; há 6 dias com preço, de 7 para comparar.');
    expect(frase(900, faixa({ dias: 1 }))).toBe('R$ 900; há 1 dia com preço, de 7 para comparar.');
    expect(frase(900, null)).toBe('R$ 900; há 0 dias com preço, de 7 para comparar.');
  });
});
