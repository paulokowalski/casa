import { describe, expect, it } from 'vitest';
import { cuidado, veiculo } from '../../test/fabricas';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { avisosCarros } from './carros';

const AGORA = new Date(2026, 11, 23, 9, 0);

describe('avisosCarros', () => {
  it('cuidado perto de vencer fica nos outros avisos e abre a tela Carros', () => {
    const carro = veiculo({
      apelido: 'Carro da família',
      cuidados: [cuidado({ id: 'c1', titulo: 'IPVA', proximaData: '2027-01-10', situacao: 'PROXIMO' })],
    });
    expect(avisosCarros([carro], AGORA)).toEqual([
      {
        id: 'carro-c1',
        tom: 'info',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/carros',
        titulo: 'IPVA · Carro da família',
        texto: 'Vence em 18 dias (10/01/2027).',
      },
    ]);
  });

  it('vencido é urgente', () => {
    const carro = veiculo({ cuidados: [cuidado({ proximaData: '2026-12-22', situacao: 'VENCIDO' })] });
    expect(avisosCarros([carro], AGORA)).toMatchObject([
      { tom: 'ruim', prioridade: PRIORIDADE.urgente, texto: 'Venceu ontem (22/12/2026).' },
    ]);
  });

  it('revisão usa a quilometragem atual do carro', () => {
    const carro = veiculo({
      quilometragem: { id: 'q', km: 50200, data: '2026-12-23', kmPorMes: null },
      cuidados: [cuidado({ tipo: 'REVISAO', proximaData: null, proximaKm: 50000, situacao: 'VENCIDO' })],
    });
    expect(avisosCarros([carro], AGORA)[0].texto).toBe('Passou dos 50.000 km.');
  });

  it('revisão perto pela quilometragem diz quanto falta', () => {
    const carro = veiculo({
      quilometragem: { id: 'q', km: 49200, data: '2026-12-23', kmPorMes: null },
      cuidados: [cuidado({ tipo: 'REVISAO', proximaData: '2027-05-15', proximaKm: 50000, situacao: 'PROXIMO' })],
    });
    expect(avisosCarros([carro], AGORA)[0].texto).toBe('Faltam 800 km para os 50.000 km ou 15/05/2027.');
  });

  it('em dia, sem próxima vez ou sem cuidados não avisa', () => {
    const carro = veiculo({
      cuidados: [cuidado({ situacao: 'EM_DIA' }), cuidado({ proximaData: null, situacao: 'SEM_PROXIMA' })],
    });
    expect(avisosCarros([carro, veiculo()], AGORA)).toEqual([]);
    expect(avisosCarros([], AGORA)).toEqual([]);
  });
});
