import { describe, expect, it } from 'vitest';
import type { AlertaSolar, SaudeSolar, TipoAlertaSolar } from '../../types/geracaoSolar';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { alertaUrgente, avisosSolar } from './solar';

const alerta = (tipo: TipoAlertaSolar): AlertaSolar => ({ tipo, titulo: `Título ${tipo}`, detalhe: 'Detalhe teste' });
const saude = (...alertas: AlertaSolar[]): SaudeSolar => ({ situacao: 'PROBLEMA', alertas, ultimaLeitura: null });

describe('avisosSolar', () => {
  it('inversor sem dados é urgente e abre a Energia Solar', () => {
    expect(avisosSolar(saude(alerta('SEM_DADOS')))).toEqual([
      {
        id: 'solar-SEM_DADOS',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link: '/energia',
        titulo: 'Título SEM_DADOS',
        texto: 'Detalhe teste',
      },
    ]);
  });

  it('dia sem geração também é urgente', () => {
    expect(avisosSolar(saude(alerta('SEM_GERACAO')))[0].prioridade).toBe(PRIORIDADE.urgente);
  });

  it('rendendo pouco e medidores discordando ficam em acompanhamento', () => {
    const avisos = avisosSolar(saude(alerta('RENDENDO_POUCO'), alerta('MEDIDORES_DISCORDAM')));
    expect(avisos.map((a) => [a.id, a.tom, a.prioridade])).toEqual([
      ['solar-RENDENDO_POUCO', 'info', PRIORIDADE.acompanhamento],
      ['solar-MEDIDORES_DISCORDAM', 'info', PRIORIDADE.acompanhamento],
    ]);
  });

  it('sem a saúde (falhou ou não é admin) não há aviso', () => {
    expect(avisosSolar(null)).toEqual([]);
    expect(avisosSolar({ situacao: 'OK', alertas: [], ultimaLeitura: null })).toEqual([]);
  });
});

describe('alertaUrgente', () => {
  it('só os dois que pedem ação na hora', () => {
    expect((['SEM_DADOS', 'SEM_GERACAO', 'RENDENDO_POUCO', 'MEDIDORES_DISCORDAM'] as const).map(alertaUrgente)).toEqual(
      [true, true, false, false],
    );
  });
});
