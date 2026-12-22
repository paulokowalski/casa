import { describe, expect, it } from 'vitest';
import { limitesDosAnos, mesDeEntrada, vizinhoNaLista } from './mesVizinho';

describe('vizinhoNaLista', () => {
  it('anda para o próximo e para o anterior da lista, pulando meses que não existem', () => {
    expect(vizinhoNaLista(['01', '03', '12'], '03', 1)).toBe('12');
    expect(vizinhoNaLista(['01', '03', '12'], '03', -1)).toBe('01');
  });

  it('não depende da ordem da lista', () => {
    expect(vizinhoNaLista(['12', '03', '01'], '03', 1)).toBe('12');
    expect(vizinhoNaLista(['2027', '2026', '2025'], '2026', -1)).toBe('2025');
  });

  it('não tem vizinho na ponta, na lista vazia nem fora da lista', () => {
    expect(vizinhoNaLista(['01'], '01', 1)).toBeNull();
    expect(vizinhoNaLista(['01'], '01', -1)).toBeNull();
    expect(vizinhoNaLista([], '01', 1)).toBeNull();
    expect(vizinhoNaLista(['01'], '', 1)).toBeNull();
  });
});

describe('mesDeEntrada', () => {
  it('avançar entra no primeiro mês do ano e voltar entra no último', () => {
    expect(mesDeEntrada(['02', '05', '11'], 1)).toBe('02');
    expect(mesDeEntrada(['02', '05', '11'], -1)).toBe('11');
  });

  it('não depende da ordem da lista nem a altera', () => {
    const codigos = ['11', '02', '05'];
    expect(mesDeEntrada(codigos, 1)).toBe('02');
    expect(mesDeEntrada(codigos, -1)).toBe('11');
    expect(codigos).toEqual(['11', '02', '05']);
  });

  it('com um mês só, entra nele; sem meses, não há entrada', () => {
    expect(mesDeEntrada(['07'], 1)).toBe('07');
    expect(mesDeEntrada(['07'], -1)).toBe('07');
    expect(mesDeEntrada([], 1)).toBeNull();
    expect(mesDeEntrada([], -1)).toBeNull();
  });
});

describe('limitesDosAnos', () => {
  const anos = [2027, 2026, 2025];

  it('marca janeiro do primeiro ano e dezembro do último', () => {
    expect(limitesDosAnos({ ano: 2025, mes: 1 }, anos)).toEqual({ primeiro: true, ultimo: false });
    expect(limitesDosAnos({ ano: 2027, mes: 12 }, anos)).toEqual({ primeiro: false, ultimo: true });
  });

  it('a virada de ano no meio da lista não é limite', () => {
    expect(limitesDosAnos({ ano: 2026, mes: 1 }, anos)).toEqual({ primeiro: false, ultimo: false });
    expect(limitesDosAnos({ ano: 2026, mes: 12 }, anos)).toEqual({ primeiro: false, ultimo: false });
  });
});
