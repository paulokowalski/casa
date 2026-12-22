import { describe, expect, it } from 'vitest';
import type { SolarHoje, SolarMes } from './tipos';
import { comparacaoComAMedia, detalheNaLinha, detalhesDoSolar, textoSemCurva } from './cartaoSolar';

const PICO = { horario: '12:05', potencia: 3200 };
const AGORA = { horario: '14:30', potencia: 800 };

function solarHoje(campos: Partial<SolarHoje> = {}): SolarHoje {
  return { kwh: 12, curva: [PICO, AGORA], pico: PICO, agora: AGORA, ...campos };
}

function solarMes(mediaDiaria: number | null): SolarMes {
  return { porDia: {}, acumulado: 0, mediaDiaria, previsao: null, diasNoMes: 31 };
}

describe('comparacaoComAMedia', () => {
  it('diz quanto hoje está acima ou abaixo da média do mês', () => {
    expect(comparacaoComAMedia(solarHoje(), solarMes(10))).toBeCloseTo(0.2);
    expect(comparacaoComAMedia(solarHoje({ kwh: 5 }), solarMes(10))).toBeCloseTo(-0.5);
  });

  it('sem geração de hoje, sem média ou com média zero não compara', () => {
    expect(comparacaoComAMedia(null, solarMes(10))).toBeNull();
    expect(comparacaoComAMedia(solarHoje({ kwh: null }), solarMes(10))).toBeNull();
    expect(comparacaoComAMedia(solarHoje(), null)).toBeNull();
    expect(comparacaoComAMedia(solarHoje(), solarMes(null))).toBeNull();
    expect(comparacaoComAMedia(solarHoje(), solarMes(0))).toBeNull();
  });

  it('hoje sem geração ainda fica cem por cento abaixo', () => {
    expect(comparacaoComAMedia(solarHoje({ kwh: 0 }), solarMes(10))).toBe(-1);
  });
});

describe('detalhesDoSolar', () => {
  it('mostra o pico e a potência de agora', () => {
    expect(detalhesDoSolar(solarHoje())).toEqual(['Pico 3,2 kW às 12:05', 'Agora 800 W']);
  });

  it('sem leitura de agora mostra só o pico', () => {
    expect(detalhesDoSolar(solarHoje({ agora: null }))).toEqual(['Pico 3,2 kW às 12:05']);
  });

  it('sem pico ou sem dados não mostra nada', () => {
    expect(detalhesDoSolar(solarHoje({ pico: null }))).toEqual([]);
    expect(detalhesDoSolar(null)).toEqual([]);
  });
});

describe('textoSemCurva', () => {
  it('falha avisa que não carregou', () => {
    expect(textoSemCurva(solarHoje(), true)).toBe('Não foi possível carregar a geração de hoje.');
  });

  it('sem leitura de potência mostra o que já foi gerado', () => {
    expect(textoSemCurva(solarHoje({ kwh: 1.5 }), false)).toBe(
      'Nenhuma leitura de potência hoje ainda. Até agora: 1,5 kWh.',
    );
  });

  it('sem geração nenhuma só avisa que não há leitura', () => {
    expect(textoSemCurva(solarHoje({ kwh: null }), false)).toBe('Nenhuma leitura de potência hoje ainda.');
    expect(textoSemCurva(null, false)).toBe('Nenhuma leitura de potência hoje ainda.');
  });
});

describe('detalheNaLinha', () => {
  it('no celular os detalhes depois do primeiro seguem na mesma linha, com a inicial minúscula e a unidade intacta', () => {
    expect(detalheNaLinha('Agora 800 W', 1, true)).toBe('· agora 800 W');
    expect(detalheNaLinha('Pico 3,2 kW às 12:05', 0, true)).toBe('Pico 3,2 kW às 12:05');
  });

  it('no computador o texto fica como está', () => {
    expect(detalheNaLinha('Agora 800 W', 1, false)).toBe('Agora 800 W');
  });
});
