import { describe, expect, it } from 'vitest';
import { linhasDaPagina, mostraRodape, ultimaPagina } from './paginaDaTabela';

describe('ultimaPagina', () => {
  it('conta as páginas a partir de zero', () => {
    expect(ultimaPagina(25, 10)).toBe(2);
    expect(ultimaPagina(20, 10)).toBe(1);
    expect(ultimaPagina(1, 10)).toBe(0);
  });

  it('lista vazia fica na primeira página', () => {
    expect(ultimaPagina(0, 10)).toBe(0);
  });
});

describe('linhasDaPagina', () => {
  const linhas = Array.from({ length: 25 }, (_, i) => i);

  it('corta só as linhas da página pedida', () => {
    expect(linhasDaPagina(linhas, 0, 10)).toStrictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(linhasDaPagina(linhas, 2, 10)).toStrictEqual([20, 21, 22, 23, 24]);
  });

  it('página além do fim vem vazia', () => {
    expect(linhasDaPagina(linhas, 5, 10)).toStrictEqual([]);
  });
});

describe('mostraRodape', () => {
  const base = { linhas: 5, temRodape: false, opcoesDeTamanho: 1, total: 5, porPagina: 10 };

  it('sem linhas não tem rodapé', () => {
    expect(mostraRodape({ ...base, linhas: 0, temRodape: true })).toBe(false);
  });

  it('aparece com conteúdo próprio, com escolha de tamanho ou com mais de uma página', () => {
    expect(mostraRodape({ ...base, temRodape: true })).toBe(true);
    expect(mostraRodape({ ...base, opcoesDeTamanho: 3 })).toBe(true);
    expect(mostraRodape({ ...base, total: 11 })).toBe(true);
  });

  it('uma página só, sem escolha de tamanho e sem conteúdo, esconde o rodapé', () => {
    expect(mostraRodape(base)).toBe(false);
  });
});
