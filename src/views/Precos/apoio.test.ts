import { describe, expect, it } from 'vitest';
import { brl, destaqueProduto, detalheDoPausado, fichaDoProduto, paraInput, regraAlerta, rodapeDaMedia } from './apoio';
import { formatCurrency } from '../../utils/format';
import type { OfertaPreco, ProdutoMonitorado, ResumoPreco } from '../../types/precos';

const oferta = (preco: number): OfertaPreco => ({
  em: '2026-12-10T12:00:00Z',
  preco,
  loja: 'Loja A',
  fonte: 'Buscapé',
  titulo: null,
  url: null,
});

const resumo = (campos: Partial<ResumoPreco> = {}): ResumoPreco => ({
  ultimo: oferta(900),
  minimo: oferta(850),
  maximo: 1200,
  media30Dias: 1000,
  buscas: 12,
  fontes: [],
  ...campos,
});

const produto = (campos: Partial<ProdutoMonitorado> = {}): ProdutoMonitorado => ({
  id: 3,
  nome: 'Console',
  ativo: true,
  termoBusca: 'console x',
  deveConter: [],
  naoConter: [],
  precoAlvo: null,
  precoMinimo: null,
  quedaPct: 10,
  resumo: resumo(),
  pontos: [],
  ...campos,
});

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

describe('paraInput (pausar e retomar)', () => {
  it('copia o cadastro e troca só o ativo', () => {
    const p = produto({ deveConter: ['x'], naoConter: ['usado'], precoAlvo: 800, precoMinimo: 300 });
    expect(paraInput(p, false)).toEqual({
      nome: 'Console',
      ativo: false,
      termoBusca: 'console x',
      deveConter: ['x'],
      naoConter: ['usado'],
      precoAlvo: 800,
      precoMinimo: 300,
      quedaPct: 10,
    });
    expect(paraInput(produto({ ativo: false }), true).ativo).toBe(true);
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
  it('sem média: só as buscas, no singular e no plural', () => {
    expect(rodapeDaMedia(resumo({ media30Dias: null, buscas: 1 }))).toBe('1 busca');
    expect(rodapeDaMedia(resumo({ media30Dias: null, buscas: 3 }))).toBe('3 buscas');
  });

  it('abaixo e acima da média, com vírgula', () => {
    expect(rodapeDaMedia(resumo())).toBe('agora -10,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1125) }))).toBe('agora +12,5% · 12 buscas');
  });

  it('igual à média fica sem sinal', () => {
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1000) }))).toBe('agora 0,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(999.6) }))).toBe('agora 0,0% · 12 buscas');
    expect(rodapeDaMedia(resumo({ ultimo: oferta(1000.4) }))).toBe('agora 0,0% · 12 buscas');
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
