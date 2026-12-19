import { describe, expect, it } from 'vitest';
import { soDigitos, textoDoFiltro, wattsDaEtiqueta } from './cartaoDoAr';

describe('soDigitos', () => {
  it('tira tudo que não é número', () => {
    expect(soDigitos(' 1.250 W')).toBe('1250');
    expect(soDigitos('abc')).toBe('');
  });
});

describe('wattsDaEtiqueta', () => {
  it('converte o texto em watts', () => {
    expect(wattsDaEtiqueta('1250')).toBe(1250);
  });

  it('vazio ou só espaços apaga a etiqueta', () => {
    expect(wattsDaEtiqueta('')).toBeNull();
    expect(wattsDaEtiqueta('   ')).toBeNull();
  });

  it('zero é um valor, não apaga', () => {
    expect(wattsDaEtiqueta('0')).toBe(0);
  });
});

describe('textoDoFiltro', () => {
  it('arredonda o percentual do filtro', () => {
    expect(textoDoFiltro(62.6)).toBe('Filtro 63%');
    expect(textoDoFiltro(0)).toBe('Filtro 0%');
  });

  it('sem leitura do filtro não mostra nada', () => {
    expect(textoDoFiltro(null)).toBeNull();
  });
});
