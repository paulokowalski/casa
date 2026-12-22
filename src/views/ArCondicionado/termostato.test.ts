import { describe, expect, it } from 'vitest';
import {
  arcoDoTermostato,
  desenhoDoTermostato,
  faixaAteOAmbiente,
  fracaoDaTemperatura,
  pontoNoArco,
} from './termostato';

describe('fracaoDaTemperatura', () => {
  it('vai de 0 em 16 graus a 1 em 30 graus', () => {
    expect(fracaoDaTemperatura(16)).toBe(0);
    expect(fracaoDaTemperatura(23)).toBe(0.5);
    expect(fracaoDaTemperatura(30)).toBe(1);
  });

  it('fora da escala fica preso na ponta', () => {
    expect(fracaoDaTemperatura(10)).toBe(0);
    expect(fracaoDaTemperatura(38)).toBe(1);
  });
});

describe('faixaAteOAmbiente', () => {
  it('liga o ajustado ao ambiente, na ordem da escala', () => {
    expect(faixaAteOAmbiente(23, 30)).toEqual([0.5, 1]);
    expect(faixaAteOAmbiente(30, 23)).toEqual([0.5, 1]);
  });

  it('sem uma das leituras não há faixa', () => {
    expect(faixaAteOAmbiente(null, 25)).toBeNull();
    expect(faixaAteOAmbiente(24, null)).toBeNull();
  });

  it('ambiente já no ajustado não tem faixa', () => {
    expect(faixaAteOAmbiente(24, 24)).toBeNull();
  });
});

describe('desenho do arco', () => {
  it('o meio da escala fica no topo', () => {
    const topo = pontoNoArco(0.5);
    expect(topo.x).toBeCloseTo(100);
    expect(topo.y).toBeCloseTo(14);
  });

  it('usa o arco maior só quando a faixa passa de meia volta', () => {
    expect(arcoDoTermostato(0, 1)).toContain('A86,86 0 1 1');
    expect(arcoDoTermostato(0.4, 0.6)).toContain('A86,86 0 0 1');
  });
});

describe('desenhoDoTermostato', () => {
  it('ligado com as duas leituras tem a faixa até o ambiente e o marcador em destaque', () => {
    expect(desenhoDoTermostato({ ligado: true, ajustado: 23, ambiente: 30 })).toEqual({
      faixa: arcoDoTermostato(0.5, 1),
      marcador: pontoNoArco(0.5),
      destaque: true,
    });
  });

  it('desligado mostra só o marcador, sem destaque', () => {
    expect(desenhoDoTermostato({ ligado: false, ajustado: 23, ambiente: 30 })).toEqual({
      faixa: null,
      marcador: pontoNoArco(0.5),
      destaque: false,
    });
  });

  it('sem temperatura ajustada não há faixa nem marcador', () => {
    expect(desenhoDoTermostato({ ligado: true, ajustado: null, ambiente: 30 })).toEqual({
      faixa: null,
      marcador: null,
      destaque: true,
    });
  });

  it('sem leitura do ambiente mostra só o marcador', () => {
    expect(desenhoDoTermostato({ ligado: true, ajustado: 23, ambiente: null })).toEqual({
      faixa: null,
      marcador: pontoNoArco(0.5),
      destaque: true,
    });
  });
});
