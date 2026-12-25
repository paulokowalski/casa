import { describe, expect, it } from 'vitest';
import { duracaoDaViagem, emOrdemDeData, entreAsMaisBaratas, menorPrecoDeCadaIda } from './melhoresDatas';
import type { SeriePreco } from '../../types/passagens';

const serie = (ida: string, preco: number, campos: Partial<SeriePreco> = {}) =>
  ({
    origem: 'AAA',
    destino: 'BBB',
    ida,
    volta: null,
    recente: true,
    ultimo: { em: '2026-12-22T08:00:00Z', preco, cias: '', escalas: 0 },
    ...campos,
  }) as SeriePreco;

const resumo = (series: SeriePreco[]) => series.map((s) => `${s.ida} ${s.ultimo.preco}`);

describe('menorPrecoDeCadaIda', () => {
  it('fica com o trecho e a duração mais baratos de cada ida, da mais barata para a mais cara', () => {
    const datas = menorPrecoDeCadaIda([
      serie('2027-01-10', 900, { volta: '2027-01-15' }),
      serie('2027-01-10', 700, { volta: '2027-01-17', destino: 'CCC' }),
      serie('2027-01-05', 800),
      serie('2027-01-05', 801, { destino: 'CCC' }),
    ]);
    expect(resumo(datas)).toEqual(['2027-01-10 700', '2027-01-05 800']);
    expect(datas[0]).toMatchObject({ destino: 'CCC', volta: '2027-01-17' });
  });

  it('preço fora da validade não entra', () => {
    const antigo = { recente: false };
    expect(
      resumo(
        menorPrecoDeCadaIda([
          serie('2027-01-10', 100, antigo),
          serie('2027-01-10', 700),
          serie('2027-01-11', 90, antigo),
        ]),
      ),
    ).toEqual(['2027-01-10 700']);
    expect(menorPrecoDeCadaIda([])).toEqual([]);
  });

  it('com o mesmo preço, a ida mais próxima vem antes', () => {
    expect(resumo(menorPrecoDeCadaIda([serie('2027-02-01', 500), serie('2026-12-30', 500)]))).toEqual([
      '2026-12-30 500',
      '2027-02-01 500',
    ]);
  });
});

describe('emOrdemDeData', () => {
  const porPreco = [serie('2027-01-10', 500), serie('2027-01-02', 600), serie('2026-12-30', 700)];

  it('mostra só as mais baratas, em ordem de data', () => {
    expect(resumo(emOrdemDeData(porPreco, 2))).toEqual(['2027-01-02 600', '2027-01-10 500']);
    expect(resumo(emOrdemDeData(porPreco, 3))).toEqual(['2026-12-30 700', '2027-01-02 600', '2027-01-10 500']);
    expect(resumo(porPreco)[0]).toBe('2027-01-10 500');
  });
});

describe('entreAsMaisBaratas', () => {
  const quais = (...precos: number[]) => {
    const porPreco = precos.map((p, i) => serie(`2027-01-1${i}`, p));
    return porPreco.filter((s) => entreAsMaisBaratas(s, porPreco)).map((s) => s.ultimo.preco);
  };

  it('destaca até 5% acima da menor', () => {
    expect(quais(1000, 1050, 1051)).toEqual([1000, 1050]);
  });

  it('não destaca nenhuma quando todas têm quase o mesmo preço', () => {
    expect(quais(1000, 1000, 1050)).toEqual([]);
  });
});

describe('duracaoDaViagem', () => {
  it('conta os dias até a volta, inclusive na virada do ano', () => {
    expect(duracaoDaViagem({ ida: '2026-12-28', volta: '2027-01-04' })).toBe('7 dias');
    expect(duracaoDaViagem({ ida: '2027-01-04', volta: '2027-01-05' })).toBe('1 dia');
    expect(duracaoDaViagem({ ida: '2027-01-04', volta: '2027-01-04' })).toBe('volta no mesmo dia');
    expect(duracaoDaViagem({ ida: '2027-01-04', volta: null })).toBe('só ida');
  });
});
