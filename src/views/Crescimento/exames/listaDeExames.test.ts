import { describe, expect, it } from 'vitest';
import type { Exame } from '../../../types/crescimento';
import { LIMITE, tamanho } from './apoio';
import { descricaoDoExame, examesPorAno, grandeDemais, textoDaQuantidade, textoSemExames } from './listaDeExames';

function exame(campos: Partial<Exame> = {}): Exame {
  return {
    id: 'e1',
    criancaId: 'c1',
    titulo: 'Hemograma',
    data: '2026-03-10',
    observacao: null,
    nomeArquivo: 'hemograma.pdf',
    tipo: 'PDF',
    bytes: 2048,
    criadoEm: '2026-03-10T10:00:00Z',
    jaExistia: false,
    ...campos,
  };
}

describe('examesPorAno', () => {
  it('agrupa pelo ano da data, na ordem em que vieram', () => {
    const lista = [exame({ id: 'a', data: '2026-03-10' }), exame({ id: 'b', data: '2025-12-01' }), exame({ id: 'c' })];
    expect(examesPorAno(lista).map(([ano, doAno]) => [ano, doAno.map((e) => e.id)])).toEqual([
      ['2026', ['a', 'c']],
      ['2025', ['b']],
    ]);
  });

  it('sem exames não há anos', () => {
    expect(examesPorAno([])).toEqual([]);
  });
});

describe('textoDaQuantidade', () => {
  it('conta os exames, no singular quando é um', () => {
    expect(textoDaQuantidade(0)).toBe('Nenhum exame guardado');
    expect(textoDaQuantidade(1)).toBe('1 exame');
    expect(textoDaQuantidade(3)).toBe('3 exames');
  });
});

describe('grandeDemais', () => {
  it('passa do limite só acima de 25 MB', () => {
    expect(grandeDemais(LIMITE)).toBe(false);
    expect(grandeDemais(LIMITE + 1)).toBe(true);
  });
});

describe('descricaoDoExame', () => {
  it('mostra a data, o tipo e o tamanho', () => {
    expect(descricaoDoExame(exame())).toBe(`10 mar 2026 · PDF · ${tamanho(2048)}`);
    expect(descricaoDoExame(exame({ tipo: 'JPEG' }))).toBe(`10 mar 2026 · Imagem · ${tamanho(2048)}`);
  });
});

describe('textoSemExames', () => {
  it('quem pode editar recebe o convite; os outros, o aviso', () => {
    expect(textoSemExames(true)).toMatch(/^Envie hemogramas/);
    expect(textoSemExames(false)).toBe('Os responsáveis ainda não enviaram exames.');
  });
});
