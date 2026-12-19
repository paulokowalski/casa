import { describe, expect, it } from 'vitest';
import { anosParaEscolher } from './anosParaEscolher';

describe('anosParaEscolher', () => {
  it('anos das compras, o ano atual, o seguinte e o escolhido, do mais novo ao mais velho', () => {
    expect(anosParaEscolher([2023, 2024], 2020, 2026)).toEqual([2027, 2026, 2024, 2023, 2020]);
  });

  it('sem compras ficam o ano atual e o seguinte', () => {
    expect(anosParaEscolher([], 2026, 2026)).toEqual([2027, 2026]);
  });

  it('ano repetido aparece uma vez só', () => {
    expect(anosParaEscolher([2026, 2027, 2026], 2027, 2026)).toEqual([2027, 2026]);
  });

  it('na virada do ano o seguinte passa a ser o novo', () => {
    expect(anosParaEscolher([], 2026, 2027)).toEqual([2028, 2027, 2026]);
  });
});
