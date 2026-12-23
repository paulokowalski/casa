import { describe, expect, it } from 'vitest';
import { cuidado } from '../../test/fabricas';
import {
  camposDoCuidado,
  cuidadoParaApi,
  erroDaProximaData,
  erroDaProximaKm,
  erroDaQuilometragem,
  dicaDaProximaVez,
  podeSalvarCuidado,
  proximaDataSugerida,
  proximaVezParaApi,
  venceTambemPorKm,
  type CamposDoCuidado,
} from './formCuidado';

const HOJE = '2026-12-23';
const campos = (mudancas: Partial<CamposDoCuidado> = {}): CamposDoCuidado => ({
  tipo: 'IPVA',
  nome: '',
  proximaData: '2027-01-10',
  proximaKm: '',
  ...mudancas,
});

describe('venceTambemPorKm', () => {
  it('só a revisão', () => {
    expect((['IPVA', 'LICENCIAMENTO', 'SEGURO', 'REVISAO', 'OUTRO'] as const).filter(venceTambemPorKm)).toEqual([
      'REVISAO',
    ]);
  });
});

describe('camposDoCuidado', () => {
  it('novo começa em IPVA e vazio', () => {
    expect(camposDoCuidado(null)).toEqual({ tipo: 'IPVA', nome: '', proximaData: '', proximaKm: '' });
  });

  it('edição traz o que estava gravado', () => {
    const revisao = cuidado({ tipo: 'REVISAO', nome: 'Troca de óleo', proximaData: null, proximaKm: 50000 });
    expect(camposDoCuidado(revisao)).toEqual({
      tipo: 'REVISAO',
      nome: 'Troca de óleo',
      proximaData: '',
      proximaKm: '50000',
    });
  });
});

describe('podeSalvarCuidado', () => {
  it('precisa da próxima data', () => {
    expect(podeSalvarCuidado(campos())).toBe(true);
    expect(podeSalvarCuidado(campos({ proximaData: '' }))).toBe(false);
  });

  it('revisão aceita data, quilometragem ou as duas', () => {
    expect(podeSalvarCuidado(campos({ tipo: 'REVISAO' }))).toBe(true);
    expect(podeSalvarCuidado(campos({ tipo: 'REVISAO', proximaData: '', proximaKm: '50.000' }))).toBe(true);
    expect(podeSalvarCuidado(campos({ tipo: 'REVISAO', proximaData: '' }))).toBe(false);
    expect(podeSalvarCuidado(campos({ tipo: 'REVISAO', proximaKm: 'muito' }))).toBe(false);
  });

  it('quilometragem escondida em outro tipo não conta nem atrapalha', () => {
    expect(podeSalvarCuidado(campos({ proximaData: '', proximaKm: '50000' }))).toBe(false);
    expect(podeSalvarCuidado(campos({ proximaKm: 'muito' }))).toBe(true);
  });

  it('outro precisa de nome', () => {
    expect(podeSalvarCuidado(campos({ tipo: 'OUTRO', nome: '  ' }))).toBe(false);
    expect(podeSalvarCuidado(campos({ tipo: 'OUTRO', nome: 'Pneus' }))).toBe(true);
  });
});

describe('dicaDaProximaVez', () => {
  it('diz o que falta enquanto não há próxima vez', () => {
    expect(dicaDaProximaVez(campos({ proximaData: '' }))).toBe('Informe a próxima data');
    expect(dicaDaProximaVez(campos({ proximaData: '', proximaKm: '50000' }))).toBe('Informe a próxima data');
    expect(dicaDaProximaVez(campos({ tipo: 'REVISAO', proximaData: '' }))).toBe(
      'Informe a próxima data ou a próxima quilometragem',
    );
  });

  it('com a próxima vez não diz nada', () => {
    expect(dicaDaProximaVez(campos())).toBeNull();
    expect(dicaDaProximaVez(campos({ tipo: 'REVISAO', proximaData: '', proximaKm: '50000' }))).toBeNull();
    expect(dicaDaProximaVez(campos({ tipo: 'OUTRO', nome: '' }))).toBeNull();
  });
});

describe('cuidadoParaApi', () => {
  it('vazio vai como nulo e o nome sem espaços em volta', () => {
    expect(cuidadoParaApi(campos())).toEqual({
      tipo: 'IPVA',
      nome: null,
      proximaData: '2027-01-10',
      proximaKm: null,
    });
    expect(cuidadoParaApi({ tipo: 'REVISAO', nome: ' Troca de óleo ', proximaData: '', proximaKm: '50.000' })).toEqual({
      tipo: 'REVISAO',
      nome: 'Troca de óleo',
      proximaData: null,
      proximaKm: 50000,
    });
  });

  it('quilometragem só vai na revisão', () => {
    expect(cuidadoParaApi(campos({ proximaKm: '50000' })).proximaKm).toBeNull();
    expect(proximaVezParaApi('SEGURO', { proximaData: '', proximaKm: '50000' })).toEqual({
      proximaData: null,
      proximaKm: null,
    });
    expect(proximaVezParaApi('REVISAO', { proximaData: '2027-12-23', proximaKm: '60000' })).toEqual({
      proximaData: '2027-12-23',
      proximaKm: 60000,
    });
  });
});

describe('proximaDataSugerida', () => {
  it('um ano depois do vencimento, mesmo pagando adiantado', () => {
    expect(proximaDataSugerida(cuidado({ proximaData: '2027-01-10' }), HOJE)).toBe('2028-01-10');
    expect(proximaDataSugerida(cuidado({ proximaData: '2026-12-10' }), HOJE)).toBe('2027-12-10');
  });

  it('revisão conta do dia em que foi feita', () => {
    expect(proximaDataSugerida(cuidado({ tipo: 'REVISAO', proximaData: '2027-01-10' }), HOJE)).toBe('2027-12-23');
  });

  it('sem data anterior ou vencido há mais de um ano, conta de hoje', () => {
    expect(proximaDataSugerida(cuidado({ proximaData: null }), HOJE)).toBe('2027-12-23');
    expect(proximaDataSugerida(cuidado({ proximaData: '2025-12-23' }), HOJE)).toBe('2027-12-23');
    expect(proximaDataSugerida(cuidado({ proximaData: '2025-12-24' }), HOJE)).toBe('2026-12-24');
  });

  it('29 de fevereiro vira 28 no ano comum', () => {
    expect(proximaDataSugerida(cuidado({ proximaData: '2028-02-29' }), HOJE)).toBe('2029-02-28');
  });
});

describe('erroDaProximaData', () => {
  it('precisa ser depois de hoje, e vazia vale', () => {
    expect(erroDaProximaData('', HOJE)).toBeNull();
    expect(erroDaProximaData('2026-12-24', HOJE)).toBeNull();
    expect(erroDaProximaData(HOJE, HOJE)).toBe('Precisa ser depois de hoje');
    expect(erroDaProximaData('2026-12-22', HOJE)).toBe('Precisa ser depois de hoje');
  });
});

describe('erroDaProximaKm', () => {
  it('vazia vale; número inteiro de 1 a 2.000.000', () => {
    expect(erroDaProximaKm('', 45000)).toBeNull();
    expect(erroDaProximaKm('1', null)).toBeNull();
    expect(erroDaProximaKm('2.000.000', null)).toBeNull();
    expect(erroDaProximaKm('2000001', null)).toBe('Até 2.000.000 km');
    expect(erroDaProximaKm('0', null)).toBe('Número inteiro');
    expect(erroDaProximaKm('muito', null)).toBe('Número inteiro');
  });

  it('com a quilometragem atual, precisa ser maior', () => {
    expect(erroDaProximaKm('45001', 45000)).toBeNull();
    expect(erroDaProximaKm('45000', 45000)).toBe('Maior que a atual (45.000 km)');
  });
});

describe('erroDaQuilometragem', () => {
  it('não pode ser menor que a última', () => {
    expect(erroDaQuilometragem('45.000', 45000)).toBeNull();
    expect(erroDaQuilometragem('44999', 45000)).toBe('Menor que a última (45.000 km)');
    expect(erroDaQuilometragem('0', null)).toBeNull();
  });

  it('recusa texto e número alto demais, e vazia ainda não é erro', () => {
    expect(erroDaQuilometragem('', 45000)).toBeNull();
    expect(erroDaQuilometragem('45 mil', null)).toBe('Número inteiro');
    expect(erroDaQuilometragem('2000001', null)).toBe('Até 2.000.000 km');
  });
});
