import { describe, expect, it } from 'vitest';
import type { Curva, PontoCrianca } from '../../types/crescimento';
import { doMaisNovo, ehLinhaDaCurva, linhasDaCurva, rotuloDaIdade } from './linhasDaCurva';

const DIAS_MES = 30.4375;

function ponto(dias: number, valor: number, campos: Partial<PontoCrianca> = {}): PontoCrianca {
  return { data: '2026-01-10', dias, valor, z: null, percentil: 50, nascimento: false, ...campos };
}

function curva(campos: Partial<Curva> = {}): Curva {
  return {
    indicador: 'PESO',
    nome: 'Peso',
    unidade: 'kg',
    idadeCorrigida: false,
    referencia: [
      { dias: 0, p3: 2.5, p15: 2.9, p50: 3.3, p85: 3.7, p97: 4.1 },
      { dias: DIAS_MES * 2, p3: 4, p15: 4.5, p50: 5, p85: 5.5, p97: 6 },
    ],
    pontos: [ponto(DIAS_MES, 4.2)],
    ...campos,
  };
}

describe('linhasDaCurva', () => {
  it('junta a referência e as medidas da criança, em ordem de idade', () => {
    const linhas = linhasDaCurva(curva());
    expect(linhas.map((l) => l.meses)).toEqual([0, 1, 2]);
    expect(linhas[0]).toMatchObject({ p50: 3.3, faixa: [2.9, 3.7] });
    expect(linhas[1]).toMatchObject({ crianca: 4.2, percentil: 50, data: '2026-01-10' });
  });

  it('medida de antes do nascimento fica no zero', () => {
    const linhas = linhasDaCurva(curva({ referencia: [], pontos: [ponto(-5, 3)] }));
    expect(linhas[0].meses).toBe(0);
  });

  it('sem curva não há linhas', () => {
    expect(linhasDaCurva(null)).toEqual([]);
  });
});

describe('rotuloDaIdade', () => {
  it('até dois anos fala em meses; depois, em anos com uma casa', () => {
    expect(rotuloDaIdade(3.4)).toBe('3m');
    expect(rotuloDaIdade(23.6)).toBe('24m');
    expect(rotuloDaIdade(30)).toBe('2.5a');
  });
});

describe('ehLinhaDaCurva', () => {
  it('reconhece uma linha pela idade em meses', () => {
    expect(ehLinhaDaCurva({ meses: 2, crianca: 5 })).toBe(true);
  });

  it('recusa o que não é linha', () => {
    expect(ehLinhaDaCurva(undefined)).toBe(false);
    expect(ehLinhaDaCurva({ meses: '2' })).toBe(false);
    expect(ehLinhaDaCurva(3)).toBe(false);
  });
});

describe('doMaisNovo', () => {
  it('põe a medida mais recente primeiro sem mexer na lista', () => {
    const lista = [ponto(1, 3), ponto(2, 4)];
    expect(doMaisNovo(lista).map((p) => p.valor)).toEqual([4, 3]);
    expect(lista[0].valor).toBe(3);
  });
});
