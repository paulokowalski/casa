import { describe, expect, it } from 'vitest';
import { ordenarAvisos } from './avisos';
import { PRIORIDADE } from '../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const aviso = (id: string, prioridade?: number): InsightDia =>
  ({ id, icone: 'dica', tom: 'neutro', titulo: id, texto: '', prioridade }) as InsightDia;

describe('ordenarAvisos', () => {
  it('põe o mais importante primeiro e mantém a ordem de chegada no empate', () => {
    const lista = ordenarAvisos([
      [aviso('curiosidade', PRIORIDADE.curiosidade), aviso('acompanha-1', PRIORIDADE.acompanhamento)],
      [aviso('urgente', PRIORIDADE.urgente), aviso('acompanha-2', PRIORIDADE.acompanhamento)],
    ]);
    expect(lista.map((a) => a.id)).toEqual(['urgente', 'acompanha-1', 'acompanha-2', 'curiosidade']);
  });

  it('sem prioridade conta como curiosidade', () => {
    const lista = ordenarAvisos([[aviso('sem'), aviso('oportunidade', PRIORIDADE.oportunidade)]]);
    expect(lista.map((a) => a.id)).toEqual(['oportunidade', 'sem']);
  });

  it('não repete o mesmo id: fica o primeiro que chegou', () => {
    const lista = ordenarAvisos([[aviso('x', PRIORIDADE.curiosidade)], [aviso('x', PRIORIDADE.urgente)]]);
    expect(lista).toHaveLength(1);
    expect(lista[0].prioridade).toBe(PRIORIDADE.curiosidade);
  });

  it('listas vazias dão lista vazia', () => {
    expect(ordenarAvisos([[], []])).toEqual([]);
  });
});
