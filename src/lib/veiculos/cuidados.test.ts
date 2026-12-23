import { describe, expect, it } from 'vitest';
import { cuidado, veiculo } from '../../test/fabricas';
import { comCuidados, detalheDoCuidado, emKm, prazoDoCuidado, textoDaQuilometragem } from './cuidados';

const AGORA = new Date(2026, 11, 23, 22, 0);
const prazo = (campos: Parameters<typeof cuidado>[0], kmAtual: number | null = null) =>
  prazoDoCuidado(cuidado(campos), kmAtual, AGORA);

describe('prazoDoCuidado', () => {
  it('conta os dias a partir de 30 dias antes e mostra só a data quando está longe', () => {
    expect(prazo({ proximaData: '2027-01-10', situacao: 'PROXIMO' })).toBe('vence em 18 dias (10/01/2027)');
    expect(prazo({ proximaData: '2027-01-22', situacao: 'PROXIMO' })).toBe('vence em 30 dias (22/01/2027)');
    expect(prazo({ proximaData: '2027-01-23', situacao: 'EM_DIA' })).toBe('23/01/2027');
  });

  it('hoje, amanhã e ontem têm nome', () => {
    expect(prazo({ proximaData: '2026-12-23', situacao: 'PROXIMO' })).toBe('vence hoje');
    expect(prazo({ proximaData: '2026-12-24', situacao: 'PROXIMO' })).toBe('vence amanhã (24/12/2026)');
    expect(prazo({ proximaData: '2026-12-22', situacao: 'VENCIDO' })).toBe('venceu ontem (22/12/2026)');
    expect(prazo({ proximaData: '2026-12-13', situacao: 'VENCIDO' })).toBe('venceu há 10 dias (13/12/2026)');
  });

  it('revisão mostra a quilometragem e quando deve chegar lá', () => {
    const revisao = { tipo: 'REVISAO', proximaData: null, proximaKm: 50000 } as const;
    expect(prazo({ ...revisao, situacao: 'EM_DIA' }, 45000)).toBe('50.000 km');
    expect(prazo({ ...revisao, situacao: 'EM_DIA', previsaoPorKm: '2027-06-07' }, 45000)).toBe(
      '50.000 km (por volta de 07/06/2027)',
    );
    expect(prazo({ ...revisao, situacao: 'EM_DIA' })).toBe('50.000 km');
  });

  it('revisão com data e quilometragem mostra as duas', () => {
    expect(prazo({ tipo: 'REVISAO', proximaData: '2027-05-15', proximaKm: 50000, situacao: 'EM_DIA' }, 45000)).toBe(
      '15/05/2027 ou 50.000 km',
    );
  });

  it('revisão perto pela quilometragem diz quanto falta', () => {
    const revisao = { tipo: 'REVISAO', proximaData: null, proximaKm: 50000, situacao: 'PROXIMO' } as const;
    expect(prazo(revisao, 49200)).toBe('faltam 800 km para os 50.000 km');
    expect(prazo(revisao, 49000)).toBe('faltam 1.000 km para os 50.000 km');
    expect(prazo(revisao, 48999)).toBe('50.000 km');
    expect(prazo(revisao, 49999)).toBe('falta 1 km para os 50.000 km');
    expect(prazo({ ...revisao, previsaoPorKm: '2027-06-07' }, 49200)).toBe(
      'faltam 800 km para os 50.000 km (por volta de 07/06/2027)',
    );
  });

  it('revisão que deve chegar à quilometragem em até 30 dias também diz quanto falta', () => {
    const revisao = { tipo: 'REVISAO', proximaData: null, proximaKm: 50000 } as const;
    expect(prazo({ ...revisao, previsaoPorKm: '2027-01-22', situacao: 'PROXIMO' }, 47000)).toBe(
      'faltam 3.000 km para os 50.000 km (por volta de 22/01/2027)',
    );
    expect(prazo({ ...revisao, previsaoPorKm: '2027-01-23', situacao: 'EM_DIA' }, 47000)).toBe(
      '50.000 km (por volta de 23/01/2027)',
    );
  });

  it('o que está perto vem primeiro', () => {
    const revisao = { tipo: 'REVISAO', proximaKm: 50000, situacao: 'PROXIMO' } as const;
    expect(prazo({ ...revisao, proximaData: '2027-05-15' }, 49200)).toBe(
      'faltam 800 km para os 50.000 km ou 15/05/2027',
    );
    expect(prazo({ ...revisao, proximaData: '2026-12-28' }, 49200)).toBe(
      'vence em 5 dias (28/12/2026) ou faltam 800 km para os 50.000 km',
    );
    expect(prazo({ ...revisao, proximaData: '2026-12-28' }, 45000)).toBe('vence em 5 dias (28/12/2026) ou 50.000 km');
  });

  it('no dia do vencimento ainda não está vencido e mostra as duas', () => {
    expect(prazo({ tipo: 'REVISAO', proximaData: '2026-12-23', proximaKm: 50000, situacao: 'PROXIMO' }, 45000)).toBe(
      'vence hoje ou 50.000 km',
    );
  });

  it('vencido mostra só o que venceu', () => {
    const revisao = { tipo: 'REVISAO', proximaKm: 50000, situacao: 'VENCIDO' } as const;
    expect(prazo({ ...revisao, proximaData: '2027-05-15' }, 50000)).toBe('passou dos 50.000 km');
    expect(prazo({ ...revisao, proximaData: '2026-12-22' }, 45000)).toBe('venceu ontem (22/12/2026)');
    expect(prazo({ ...revisao, proximaData: '2026-12-22' }, 51000)).toBe(
      'venceu ontem (22/12/2026) e passou dos 50.000 km',
    );
  });

  it('sem próxima vez diz isso', () => {
    expect(prazo({ proximaData: null, situacao: 'SEM_PROXIMA' })).toBe('sem próxima data');
  });
});

describe('detalheDoCuidado', () => {
  it('acrescenta quando foi feito', () => {
    const feito = cuidado({ proximaData: '2027-12-23', feitoEm: '2026-12-23', situacao: 'EM_DIA' });
    expect(detalheDoCuidado(feito, null, AGORA)).toBe('23/12/2027 · feito em 23/12/2026');
  });

  it('nunca feito mostra só o prazo', () => {
    expect(detalheDoCuidado(cuidado({ proximaData: '2027-12-23', situacao: 'EM_DIA' }), null, AGORA)).toBe(
      '23/12/2027',
    );
  });
});

describe('textoDaQuilometragem', () => {
  it('mostra a data e a média quando existem', () => {
    expect(textoDaQuilometragem({ id: 'q', km: 45000, data: '2026-12-23', kmPorMes: 900 })).toBe(
      '45.000 km · em 23/12/2026 · 900 km/mês',
    );
    expect(textoDaQuilometragem({ id: 'q', km: 45000, data: '2026-12-23', kmPorMes: null })).toBe(
      '45.000 km · em 23/12/2026',
    );
  });

  it('carro parado mostra média zero', () => {
    expect(textoDaQuilometragem({ id: 'q', km: 0, data: '2026-12-23', kmPorMes: 0 })).toBe(
      '0 km · em 23/12/2026 · 0 km/mês',
    );
  });

  it('a da ficha antiga não tem data, e sem registro diz que falta', () => {
    expect(textoDaQuilometragem({ id: 'q', km: 45000, data: null, kmPorMes: null })).toBe(
      '45.000 km · data não informada',
    );
    expect(textoDaQuilometragem(null)).toBe('Quilometragem não informada');
  });
});

describe('emKm', () => {
  it('usa ponto de milhar', () => {
    expect(emKm(1234567)).toBe('1.234.567 km');
  });
});

describe('comCuidados', () => {
  it('carro que a API manda sem cuidados nem quilometragem fica com a lista vazia', () => {
    const { cuidados: _cuidados, quilometragem: _quilometragem, ...antigo } = veiculo();
    expect(comCuidados(antigo)).toEqual(veiculo({ cuidados: [], quilometragem: null }));
  });

  it('mantém os que vieram', () => {
    const carro = veiculo({
      cuidados: [cuidado()],
      quilometragem: { id: 'q', km: 45000, data: null, kmPorMes: null },
    });
    expect(comCuidados(carro)).toEqual(carro);
  });
});
