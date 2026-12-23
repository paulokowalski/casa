import { describe, expect, it } from 'vitest';
import {
  FICHA_VAZIA,
  codigoFipeValido,
  consultaDo,
  errosDa,
  fichaDo,
  fichaParaApi,
  type Ficha,
} from './fichaDoVeiculo';
import type { Veiculo } from '../../types/veiculos';

const veiculo = (mudancas: Partial<Veiculo> = {}): Veiculo => ({
  id: 'c1',
  apelido: 'Carro de teste',
  codigoFipe: '005329-5',
  anoModelo: '2020-1',
  marca: 'Marca',
  modelo: 'Modelo Turbo',
  ano: 2020,
  combustivel: 'Gasolina',
  ficha: {
    placa: 'ABC1D23',
    cor: 'Prata',
    motor: '2.0',
    potenciaCv: 150,
    cambio: 'Automático',
    consumoCidade: 9.5,
    consumoEstrada: 12,
    quilometragem: 45000,
    observacoes: 'Revisado',
  },
  valorAtual: 80000,
  mesReferencia: '11/2026',
  historico: [],
  quilometragem: { id: 'q1', km: 45000, data: '2026-12-01', kmPorMes: null },
  cuidados: [],
  atualizadoEm: '2026-12-01T10:00:00Z',
  ...mudancas,
});

const ficha = (mudancas: Partial<Ficha> = {}): Ficha => ({ ...FICHA_VAZIA, ...mudancas });

describe('fichaDo', () => {
  it('passa os números para texto com vírgula', () => {
    expect(fichaDo(veiculo())).toEqual({
      placa: 'ABC1D23',
      cor: 'Prata',
      motor: '2.0',
      potenciaCv: '150',
      cambio: 'Automático',
      consumoCidade: '9,5',
      consumoEstrada: '12',
      quilometragem: '',
      observacoes: 'Revisado',
    });
  });

  it('a quilometragem não volta para a API ao editar: ela tem o próprio registro', () => {
    expect(fichaParaApi(fichaDo(veiculo())).quilometragem).toBeNull();
  });

  it('campos sem valor viram texto vazio', () => {
    const semFicha = veiculo({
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
    });
    expect(fichaDo(semFicha)).toEqual(FICHA_VAZIA);
  });
});

describe('consultaDo', () => {
  it('monta a consulta FIPE com os dados do carro', () => {
    expect(consultaDo(veiculo())).toEqual({
      codigoFipe: '005329-5',
      anoModelo: '2020-1',
      marca: 'Marca',
      modelo: 'Modelo Turbo',
      ano: 2020,
      combustivel: 'Gasolina',
      valor: 80000,
      mesReferencia: '11/2026',
    });
  });

  it('sem valor nem mês de referência fica zero e vazio', () => {
    const consulta = consultaDo(veiculo({ valorAtual: null, mesReferencia: null }));
    expect(consulta.valor).toBe(0);
    expect(consulta.mesReferencia).toBe('');
  });
});

describe('errosDa', () => {
  it('ficha vazia não tem erro', () => {
    expect(errosDa(FICHA_VAZIA)).toEqual({});
  });

  it('aceita placa antiga e Mercosul, em minúsculas e com espaços', () => {
    expect(errosDa(ficha({ placa: ' abc-1234 ' }))).toEqual({});
    expect(errosDa(ficha({ placa: 'ABC1D23' }))).toEqual({});
  });

  it('recusa placa fora do padrão', () => {
    expect(errosDa(ficha({ placa: 'AB1234' })).placa).toBe('Ex.: ABC1D23 ou ABC-1234');
  });

  it('potência precisa ser inteiro entre 1 e 2000', () => {
    expect(errosDa(ficha({ potenciaCv: '2000' }))).toEqual({});
    expect(errosDa(ficha({ potenciaCv: '0' })).potenciaCv).toBe('Número inteiro');
    expect(errosDa(ficha({ potenciaCv: '2001' })).potenciaCv).toBe('Número inteiro');
    expect(errosDa(ficha({ potenciaCv: 'muito' })).potenciaCv).toBe('Número inteiro');
  });

  it('quilometragem aceita ponto de milhar e recusa texto', () => {
    expect(errosDa(ficha({ quilometragem: '45.000' }))).toEqual({});
    expect(errosDa(ficha({ quilometragem: 'muito' })).quilometragem).toBe('Número inteiro');
  });

  it('consumo aceita uma casa decimal com vírgula ou ponto', () => {
    expect(errosDa(ficha({ consumoCidade: '9,5', consumoEstrada: '12.5' }))).toEqual({});
  });

  it('consumo recusa zero, duas casas e mais de três dígitos', () => {
    expect(errosDa(ficha({ consumoCidade: '0' })).consumoCidade).toBe('Ex.: 9,5');
    expect(errosDa(ficha({ consumoEstrada: '9,55' })).consumoEstrada).toBe('Ex.: 9,5');
    expect(errosDa(ficha({ consumoCidade: '1000' })).consumoCidade).toBe('Ex.: 9,5');
  });
});

describe('fichaParaApi', () => {
  it('converte texto em número e tira espaços', () => {
    expect(
      fichaParaApi(
        ficha({
          placa: ' ABC1D23 ',
          cor: 'Prata',
          motor: '2.0',
          potenciaCv: '150',
          cambio: 'Automático',
          consumoCidade: '9,5',
          consumoEstrada: '12',
          quilometragem: '45.000',
          observacoes: ' Revisado ',
        }),
      ),
    ).toEqual({
      placa: 'ABC1D23',
      cor: 'Prata',
      motor: '2.0',
      potenciaCv: 150,
      cambio: 'Automático',
      consumoCidade: 9.5,
      consumoEstrada: 12,
      quilometragem: 45000,
      observacoes: 'Revisado',
    });
  });

  it('campos vazios ou só com espaços vão como nulo', () => {
    expect(fichaParaApi(ficha({ cor: '   ' }))).toEqual({
      placa: null,
      cor: null,
      motor: null,
      potenciaCv: null,
      cambio: null,
      consumoCidade: null,
      consumoEstrada: null,
      quilometragem: null,
      observacoes: null,
    });
  });
});

describe('codigoFipeValido', () => {
  it('aceita seis dígitos, traço e um dígito, com espaços em volta', () => {
    expect(codigoFipeValido(' 005329-5 ')).toBe(true);
  });

  it('recusa vazio e formato errado', () => {
    expect(codigoFipeValido('')).toBe(false);
    expect(codigoFipeValido('0053295')).toBe(false);
    expect(codigoFipeValido('05329-5')).toBe(false);
  });
});
