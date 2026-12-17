import { describe, expect, it } from 'vitest';
import { anoDoModelo, camposDaFicha, mesDoGrafico, textoDaVariacao, variacao12Meses } from './apoio';
import type { FichaTecnica, Veiculo } from '../../types/veiculos';

const fichaVazia: FichaTecnica = {
  placa: null,
  cor: null,
  motor: null,
  potenciaCv: null,
  cambio: null,
  consumoCidade: null,
  consumoEstrada: null,
  quilometragem: null,
  observacoes: null,
};

/** Carro de teste com um ponto por valor, um mês depois do outro a partir de 01/2025. */
const carro = (valores: number[]): Veiculo => ({
  id: 'c1',
  apelido: 'Carro de teste',
  codigoFipe: '000000-0',
  anoModelo: '2020-1',
  marca: 'Marca',
  modelo: 'Modelo',
  ano: 2020,
  combustivel: 'Gasolina',
  ficha: fichaVazia,
  valorAtual: valores.at(-1) ?? null,
  mesReferencia: null,
  historico: valores.map((valor, i) => ({
    mesReferencia: `${String((i % 12) + 1).padStart(2, '0')}/${2025 + Math.floor(i / 12)}`,
    valor,
  })),
  atualizadoEm: '2026-12-01T10:00:00Z',
});

describe('variacao12Meses', () => {
  it('sem histórico ou com um mês só não tem variação', () => {
    expect(variacao12Meses(carro([]))).toBeNull();
    expect(variacao12Meses(carro([50000]))).toBeNull();
  });

  it('com menos de 13 meses compara com o mais antigo', () => {
    expect(variacao12Meses(carro([50000, 49000, 45000]))).toBeCloseTo(-10);
  });

  it('com 13 meses ou mais compara com o de 12 meses atrás', () => {
    // 14 pontos: o de 12 meses atrás é o segundo (60000); o primeiro (100000) fica de fora
    const valores = [100000, 60000, ...Array(11).fill(55000), 66000];
    expect(variacao12Meses(carro(valores))).toBeCloseTo(10);
  });

  it('valor inicial zero não divide por zero', () => {
    expect(variacao12Meses(carro([0, 50000]))).toBeNull();
  });
});

describe('textoDaVariacao', () => {
  it('sinal de mais só na alta, vírgula e uma casa', () => {
    expect(textoDaVariacao(null)).toBe('—');
    expect(textoDaVariacao(3.24)).toBe('+3,2%');
    expect(textoDaVariacao(-10)).toBe('-10,0%');
    expect(textoDaVariacao(0)).toBe('0,0%');
    expect(textoDaVariacao(-0.04)).toBe('0,0%');
    expect(textoDaVariacao(0.04)).toBe('0,0%');
    expect(textoDaVariacao(0.05)).toBe('+0,1%');
  });
});

describe('anoDoModelo', () => {
  it('32000 da FIPE é zero km', () => {
    expect(anoDoModelo(32000)).toBe('0 km');
    expect(anoDoModelo(2024)).toBe('2024');
  });
});

describe('mesDoGrafico', () => {
  it('encurta o ano do MM/AAAA e deixa outro formato como veio', () => {
    expect(mesDoGrafico('03/2026')).toBe('03/26');
    expect(mesDoGrafico('dezembro de 2026')).toBe('dezembro de 2026');
  });
});

describe('camposDaFicha', () => {
  it('ficha vazia não tem campos', () => {
    expect(camposDaFicha(fichaVazia)).toEqual([]);
  });

  it('formata quilometragem, potência e consumo e pula os vazios', () => {
    const ficha: FichaTecnica = {
      ...fichaVazia,
      cor: 'Prata',
      quilometragem: 45200,
      potenciaCv: 116,
      consumoCidade: 11.5,
      consumoEstrada: 14.2,
      observacoes: 'nota',
    };
    expect(camposDaFicha(ficha)).toEqual([
      ['Cor', 'Prata'],
      ['Quilometragem', '45.200 km'],
      ['Potência', '116 cv'],
      ['Consumo (km/l)', '11,5 cidade · 14,2 estrada'],
    ]);
  });

  it('consumo só de estrada e quilometragem zero continuam aparecendo', () => {
    expect(camposDaFicha({ ...fichaVazia, consumoEstrada: 15, quilometragem: 0 })).toEqual([
      ['Quilometragem', '0 km'],
      ['Consumo (km/l)', '15 estrada'],
    ]);
  });

  it('texto vazio conta como não preenchido', () => {
    expect(camposDaFicha({ ...fichaVazia, motor: '' })).toEqual([]);
  });
});
