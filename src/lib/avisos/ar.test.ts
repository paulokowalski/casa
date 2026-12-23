import { describe, expect, it } from 'vitest';
import type { ArAlerta, TipoAlerta } from '../../types/arCondicionado';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { avisosAr } from './ar';

const alerta = (tipo: TipoAlerta, aparelho = 'ar1'): ArAlerta => ({
  aparelho,
  nome: 'Quarto teste',
  nivel: 'CRITICO',
  tipo,
  titulo: `Quarto teste: título ${tipo}`,
  detalhe: 'Detalhe do alerta',
  desde: null,
});

describe('avisosAr', () => {
  it('compressor no máximo é urgente e abre a tela do ar', () => {
    expect(avisosAr({ aparelhos: [], alertas: [alerta('COMPRESSOR_NO_MAXIMO')] })).toEqual([
      {
        id: 'ar-COMPRESSOR_NO_MAXIMO-ar1',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link: '/ar-condicionado',
        titulo: 'Quarto teste: título COMPRESSOR_NO_MAXIMO',
        texto: 'Detalhe do alerta',
      },
    ]);
  });

  it('ar que não desligou na hora programada é urgente', () => {
    expect(avisosAr({ aparelhos: [], alertas: [alerta('NAO_DESLIGOU')] })).toMatchObject([
      { id: 'ar-NAO_DESLIGOU-ar1', tom: 'ruim', prioridade: PRIORIDADE.urgente },
    ]);
  });

  it('ajuste baixo, sem leitura, sem conexão e ligado demais entram nos outros avisos', () => {
    const lista = avisosAr({
      aparelhos: [],
      alertas: [alerta('AJUSTE_BAIXO'), alerta('SEM_LEITURA'), alerta('SEM_CONEXAO'), alerta('LIGADO_DEMAIS')],
    });
    expect(lista.map((a) => [a.tom, a.prioridade])).toEqual([
      ['info', PRIORIDADE.acompanhamento],
      ['info', PRIORIDADE.acompanhamento],
      ['info', PRIORIDADE.acompanhamento],
      ['info', PRIORIDADE.acompanhamento],
    ]);
  });

  it('sem leitura da API ou sem alerta não avisa', () => {
    expect(avisosAr(null)).toEqual([]);
    expect(avisosAr({ aparelhos: [], alertas: [] })).toEqual([]);
  });
});
