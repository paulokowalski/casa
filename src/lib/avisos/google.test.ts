import { describe, expect, it } from 'vitest';
import type { EstadoGoogle } from '../../types/agenda';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { avisosGoogle, problemaDoGoogle } from './google';

const AGORA = new Date('2026-12-24T15:00:00-03:00');

const estado = (e: Partial<EstadoGoogle> = {}): EstadoGoogle => ({
  disponivel: true,
  conectado: true,
  email: null,
  sincronizadoEm: '2026-12-24T14:55:00-03:00',
  erro: null,
  ...e,
});

describe('problemaDoGoogle', () => {
  it('até 3 horas sem sincronizar não é problema, mesmo com uma falha passageira', () => {
    expect(problemaDoGoogle(estado(), AGORA)).toBeNull();
    expect(problemaDoGoogle(estado({ sincronizadoEm: '2026-12-24T12:00:00-03:00', erro: 'Falha' }), AGORA)).toBeNull();
  });

  it('mais de 3 horas sem sincronizar diz desde quando e o motivo', () => {
    const parado = estado({ sincronizadoEm: '2026-12-24T11:59:00-03:00' });
    const desde = new Date('2026-12-24T11:59:00-03:00').toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    expect(problemaDoGoogle(parado, AGORA)).toBe(`Sem sincronizar desde ${desde}.`);
    expect(problemaDoGoogle({ ...parado, erro: 'O Google recusou o acesso.' }, AGORA)).toBe(
      `Sem sincronizar desde ${desde}. O Google recusou o acesso.`,
    );
  });

  it('nunca sincronizou: só é problema quando já falhou', () => {
    expect(problemaDoGoogle(estado({ sincronizadoEm: null }), AGORA)).toBeNull();
    expect(problemaDoGoogle(estado({ sincronizadoEm: null, erro: 'O Google recusou o acesso.' }), AGORA)).toBe(
      'Ainda não sincronizou. O Google recusou o acesso.',
    );
  });

  it('desconectado, sem configuração no servidor ou sem resposta não é problema', () => {
    const antigo = { sincronizadoEm: '2026-12-01T10:00:00-03:00', erro: 'Falha' };
    expect(problemaDoGoogle(estado({ ...antigo, conectado: false }), AGORA)).toBeNull();
    expect(problemaDoGoogle(estado({ ...antigo, disponivel: false }), AGORA)).toBeNull();
    expect(problemaDoGoogle(null, AGORA)).toBeNull();
  });
});

describe('avisosGoogle', () => {
  it('Google parado vira um aviso de acompanhamento que leva à Agenda', () => {
    expect(avisosGoogle(estado({ sincronizadoEm: null, erro: 'O Google recusou o acesso.' }), AGORA)).toEqual([
      {
        id: 'agenda-google-parado',
        tom: 'ruim',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/agenda',
        titulo: 'Google Agenda parado',
        texto: 'Ainda não sincronizou. O Google recusou o acesso.',
      },
    ]);
  });

  it('sincronizando normalmente não avisa', () => {
    expect(avisosGoogle(estado(), AGORA)).toEqual([]);
    expect(avisosGoogle(null, AGORA)).toEqual([]);
  });
});
