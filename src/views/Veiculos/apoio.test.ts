import { describe, expect, it } from 'vitest';
import { anoDoModelo, camposDaFicha, mesDoGrafico, pedeAnoModelo, textoDaVariacao } from './apoio';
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

const carro = (campos: Partial<Veiculo> = {}): Veiculo => ({
  id: 'c1',
  apelido: 'Carro de teste',
  codigoFipe: '000000-0',
  anoModelo: '2020-1',
  marca: 'Marca',
  modelo: 'Modelo',
  ano: 2020,
  combustivel: 'Gasolina',
  ficha: fichaVazia,
  valorAtual: null,
  mesReferencia: null,
  historico: [],
  atualizadoEm: '2026-12-01T10:00:00Z',
  ...campos,
});

describe('pedeAnoModelo', () => {
  const de = (primeiro: string) => [
    { mesReferencia: primeiro, valor: 90000 },
    { mesReferencia: '12/2026', valor: 88000 },
  ];

  it('zero km com 12 meses de histórico pede a troca', () => {
    expect(pedeAnoModelo(carro({ ano: 32000, historico: de('12/2025') }))).toBe(true);
  });

  it('zero km com menos de 12 meses ainda não pede', () => {
    expect(pedeAnoModelo(carro({ ano: 32000, historico: de('01/2026') }))).toBe(false);
    expect(pedeAnoModelo(carro({ ano: 32000 }))).toBe(false);
  });

  it('carro com ano-modelo não pede, por mais longo que seja o histórico', () => {
    expect(pedeAnoModelo(carro({ ano: 2020, historico: de('01/2020') }))).toBe(false);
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
