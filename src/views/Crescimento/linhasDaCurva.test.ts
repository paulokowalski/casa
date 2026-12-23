import { describe, expect, it } from 'vitest';
import type { Curva, PontoCrianca } from '../../types/crescimento';
import { doMaisNovo, ehLinhaDaCurva, fraseDoPercentil, linhasDaCurva, rotuloDaIdade } from './linhasDaCurva';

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

describe('fraseDoPercentil', () => {
  it('explica o percentil do peso de uma menina', () => {
    expect(fraseDoPercentil('PESO', 'F', 40.4)).toBe('P40: de cada 100 meninas da mesma idade, 40 pesam menos.');
  });

  it('explica a altura e a cabeça de um menino', () => {
    expect(fraseDoPercentil('COMPRIMENTO', 'M', 72)).toBe(
      'P72: de cada 100 meninos da mesma idade, 72 são mais baixos.',
    );
    expect(fraseDoPercentil('PERIMETRO', 'M', 15)).toBe(
      'P15: de cada 100 meninos da mesma idade, 15 têm a cabeça menor.',
    );
  });

  it('abaixo de 1 e acima de 99 não arredonda para um número que não existe', () => {
    expect(fraseDoPercentil('PESO', 'F', 0.4)).toBe('P<1: de cada 100 meninas da mesma idade, menos de 1 pesa menos.');
    expect(fraseDoPercentil('PESO', 'M', 99.6)).toBe(
      'P>99: de cada 100 meninos da mesma idade, mais de 99 pesam menos.',
    );
  });

  it('sem percentil não tem frase', () => {
    expect(fraseDoPercentil('PESO', 'F', null)).toBeNull();
  });

  it('no P1 fala de uma criança só, no singular', () => {
    expect(fraseDoPercentil('PESO', 'F', 1)).toBe('P1: de cada 100 meninas da mesma idade, 1 pesa menos.');
    expect(fraseDoPercentil('PESO', 'F', 1.4)).toBe('P1: de cada 100 meninas da mesma idade, 1 pesa menos.');
  });

  it('no P99 ainda fala de 99, no plural', () => {
    expect(fraseDoPercentil('PESO', 'M', 99)).toBe('P99: de cada 100 meninos da mesma idade, 99 pesam menos.');
  });
});
