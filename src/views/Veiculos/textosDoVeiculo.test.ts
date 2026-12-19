import { describe, expect, it } from 'vitest';
import type { Veiculo } from '../../types/veiculos';
import { fipeDoVeiculo, mensagemDoSalvo, rodapeDoHistorico, rodapeDoValor } from './textosDoVeiculo';

function veiculo(campos: Partial<Veiculo> = {}): Veiculo {
  return {
    id: 'c1',
    apelido: 'Carro de teste',
    codigoFipe: '000000-0',
    anoModelo: '2020-1',
    marca: 'Marca',
    modelo: 'Modelo',
    ano: 2020,
    combustivel: 'Gasolina',
    ficha: {
      placa: null,
      cor: null,
      motor: null,
      potenciaCv: null,
      cambio: null,
      consumoCidade: null,
      consumoEstrada: null,
      quilometragem: null,
      observacoes: null,
    },
    valorAtual: 50000,
    mesReferencia: '12/2026',
    historico: [],
    atualizadoEm: '2026-12-01T10:00:00Z',
    ...campos,
  };
}

describe('fipeDoVeiculo', () => {
  it('traz os dados da FIPE do carro', () => {
    expect(fipeDoVeiculo(veiculo())).toEqual({
      codigoFipe: '000000-0',
      anoModelo: '2020-1',
      marca: 'Marca',
      modelo: 'Modelo',
      ano: 2020,
      combustivel: 'Gasolina',
      valor: 50000,
      mesReferencia: '12/2026',
    });
  });

  it('carro ainda sem consulta fica com valor zero e sem mês', () => {
    const fipe = fipeDoVeiculo(veiculo({ valorAtual: null, mesReferencia: null }));
    expect(fipe.valor).toBe(0);
    expect(fipe.mesReferencia).toBe('');
  });
});

describe('rodapeDoHistorico', () => {
  it('conta os meses de histórico, no singular quando é um', () => {
    expect(rodapeDoHistorico(1)).toBe('1 mês de histórico');
    expect(rodapeDoHistorico(12)).toBe('12 meses de histórico');
    expect(rodapeDoHistorico(0)).toBe('0 meses de histórico');
  });
});

describe('rodapeDoValor', () => {
  it('mostra o mês de referência ou avisa que ainda não consultou', () => {
    expect(rodapeDoValor('12/2026')).toBe('referência 12/2026');
    expect(rodapeDoValor(null)).toBe('sem consulta ainda');
  });
});

describe('mensagemDoSalvo', () => {
  it('edição confirma que salvou; cadastro avisa da consulta diária', () => {
    expect(mensagemDoSalvo('Gol', true)).toBe('"Gol" salvo.');
    expect(mensagemDoSalvo('Gol', false)).toBe('"Gol" cadastrado. A FIPE é consultada todo dia.');
  });
});
