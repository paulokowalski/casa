import { describe, expect, it } from 'vitest';
import { VAZIO, doProduto, emReais, errosDoForm, paraInput, sugestaoDeAlvo, type Form } from './formProduto';
import { produtoMonitorado, resumoDePreco } from '../../test/fabricas';
import type { ProdutoMonitorado } from '../../types/precos';

const form = (campos: Partial<Form> = {}): Form => ({ ...VAZIO, ...campos });

const produto = (campos: Partial<ProdutoMonitorado> = {}) =>
  produtoMonitorado({ deveConter: ['console x', '1tb'], quedaPct: 15, resumo: null, ...campos });

describe('errosDoForm', () => {
  it('formulário em branco não tem erro', () => {
    expect(errosDoForm(VAZIO)).toEqual({});
  });

  it('preço-alvo aceita centavos e recusa zero e texto', () => {
    expect(errosDoForm(form({ precoAlvo: '8.999,90' }))).toEqual({});
    expect(errosDoForm(form({ precoAlvo: '0' })).precoAlvo).toBe('Valor inválido. Ex.: 8.999,90');
    expect(errosDoForm(form({ precoAlvo: 'caro' })).precoAlvo).toBe('Valor inválido. Ex.: 8.999,90');
  });

  it('preço mínimo inválido', () => {
    expect(errosDoForm(form({ precoMinimo: '0' })).precoMinimo).toBe('Valor inválido. Ex.: 5.000');
    expect(errosDoForm(form({ precoMinimo: '1,2,3' })).precoMinimo).toBe('Valor inválido. Ex.: 5.000');
  });

  it('preço mínimo precisa ficar abaixo do alvo (igual também é erro)', () => {
    expect(errosDoForm(form({ precoAlvo: '5.000', precoMinimo: '5.000' })).precoMinimo).toBe(
      'Precisa ser menor que o alvo',
    );
    expect(errosDoForm(form({ precoAlvo: '5.000', precoMinimo: '4.999,99' }))).toEqual({});
  });

  it('mínimo sem alvo, ou com alvo inválido, não compara', () => {
    expect(errosDoForm(form({ precoMinimo: '5.000' }))).toEqual({});
    expect(errosDoForm(form({ precoAlvo: 'x', precoMinimo: '5.000' }))).toEqual({
      precoAlvo: 'Valor inválido. Ex.: 8.999,90',
    });
  });

  it('queda: de 1 a 90, vazio passa', () => {
    expect(errosDoForm(form({ quedaPct: '' }))).toEqual({});
    expect(errosDoForm(form({ quedaPct: '90' }))).toEqual({});
    for (const v of ['0', '91', '10,5', 'x']) {
      expect(errosDoForm(form({ quedaPct: v })).quedaPct, v).toBe('Número inteiro de 1 a 90');
    }
  });
});

describe('paraInput', () => {
  it('limpa nome e pesquisa e separa as palavras por vírgula, sem itens vazios', () => {
    const i = paraInput(
      form({
        nome: ' Console ',
        termoBusca: ' console x ',
        deveConter: 'console x, 1tb, , gta vi|grand theft auto vi',
        naoConter: '  ',
      }),
    );
    expect(i).toEqual({
      nome: 'Console',
      ativo: true,
      termoBusca: 'console x',
      deveConter: ['console x', '1tb', 'gta vi|grand theft auto vi'],
      naoConter: [],
      precoAlvo: null,
      precoMinimo: null,
      quedaPct: 10,
    });
  });

  it('lê os preços no formato brasileiro e a queda digitada', () => {
    expect(paraInput(form({ precoAlvo: '8.999,90', precoMinimo: '5.000', quedaPct: '20' }))).toMatchObject({
      precoAlvo: 8999.9,
      precoMinimo: 5000,
      quedaPct: 20,
    });
  });

  it('queda vazia usa 10', () => {
    expect(paraInput(form({ quedaPct: '' })).quedaPct).toBe(10);
  });
});

describe('doProduto', () => {
  it('monta o formulário do produto salvo', () => {
    expect(doProduto(produto({ naoConter: ['usado', 'ps4'], precoAlvo: 8999.9, precoMinimo: 5000 }))).toEqual({
      nome: 'Console',
      ativo: true,
      termoBusca: 'console x',
      deveConter: 'console x, 1tb',
      naoConter: 'usado, ps4',
      precoAlvo: '8.999,9',
      precoMinimo: '5.000',
      quedaPct: '15',
    });
  });

  it('sem preços os campos ficam vazios', () => {
    expect(doProduto(produto())).toMatchObject({ precoAlvo: '', precoMinimo: '' });
  });

  it('o produto salvo volta ao mesmo input', () => {
    const p = produto({ naoConter: ['usado'], precoAlvo: 1234567.5, precoMinimo: 0.5 });
    const { id: _id, falhasSeguidas: _f, resumo: _r, pontos: _p, vigia: _v, ...input } = p;
    expect(paraInput(doProduto(p))).toEqual(input);
  });
});

describe('sugestaoDeAlvo', () => {
  const comMenor = (menor: number, dias = 30) =>
    produto({ resumo: resumoDePreco({ noventaDias: { menor, maior: 2000, media: 1500, dias } }) });

  it('sugere o menor de 90 dias a partir de 7 dias com preço', () => {
    expect(sugestaoDeAlvo(comMenor(899.9, 6), form())).toBeNull();
    expect(sugestaoDeAlvo(comMenor(899.9, 7), form())).toEqual({ menor: 899.9, jaEhOAlvo: false });
  });

  it('produto novo, sem preços ou sem preços em 90 dias não tem sugestão', () => {
    expect(sugestaoDeAlvo(null, form())).toBeNull();
    expect(sugestaoDeAlvo(produto(), form())).toBeNull();
    expect(sugestaoDeAlvo(produto({ resumo: resumoDePreco() }), form())).toBeNull();
  });

  it('acompanha o alvo digitado, em qualquer formato', () => {
    expect(sugestaoDeAlvo(comMenor(1899.9), form({ precoAlvo: '1.899,90' }))?.jaEhOAlvo).toBe(true);
    expect(sugestaoDeAlvo(comMenor(1899.9), form({ precoAlvo: '1.899' }))?.jaEhOAlvo).toBe(false);
    expect(sugestaoDeAlvo(comMenor(1899.9), form({ precoAlvo: 'x' }))?.jaEhOAlvo).toBe(false);
  });

  it('não sugere alvo que o preço mínimo digitado recusaria', () => {
    expect(sugestaoDeAlvo(comMenor(900), form({ precoMinimo: '899,99' }))).not.toBeNull();
    expect(sugestaoDeAlvo(comMenor(900), form({ precoMinimo: '900' }))).toBeNull();
    expect(sugestaoDeAlvo(comMenor(900), form({ precoMinimo: '901' }))).toBeNull();
    expect(sugestaoDeAlvo(comMenor(900), form({ precoMinimo: 'x' }))).not.toBeNull();
  });

  it('o valor sugerido entra no campo e volta igual', () => {
    expect(paraInput(form({ precoAlvo: emReais(1899.9) })).precoAlvo).toBe(1899.9);
  });
});

describe('emReais', () => {
  it('milhar com ponto, até dois decimais com vírgula', () => {
    expect(emReais(null)).toBe('');
    expect(emReais(1500)).toBe('1.500');
    expect(emReais(1500.456)).toBe('1.500,46');
  });
});
