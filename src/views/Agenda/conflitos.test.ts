import { describe, expect, it } from 'vitest';
import { itemAgenda } from '../../test/fabricas';
import { avisoDeConflito, conflitosDe } from './conflitos';

const novo = { id: null, data: '2026-12-24', hora: '10:00' };
const dentista = (campos: Parameters<typeof itemAgenda>[0] = {}) =>
  itemAgenda({ titulo: 'Dentista', data: '2026-12-24', hora: '10:30:00', compromissoId: 'c1', ...campos });
const quantos = (campos: Parameters<typeof itemAgenda>[0], alvo = novo) => conflitosDe([dentista(campos)], alvo).length;

describe('conflitosDe', () => {
  it('menos de 1 h antes ou depois é conflito; 1 h exata não é', () => {
    expect(quantos({ hora: '10:59:00' })).toBe(1);
    expect(quantos({ hora: '11:00:00' })).toBe(0);
    expect(quantos({ hora: '09:01:00' })).toBe(1);
    expect(quantos({ hora: '09:00:00' })).toBe(0);
    expect(quantos({ hora: '10:00:00' })).toBe(1);
  });

  it('só o que tem lugar e hora para estar: compromisso, consulta e evento do Google', () => {
    expect(quantos({ tipo: 'CONSULTA', compromissoId: null })).toBe(1);
    expect(quantos({ tipo: 'GOOGLE', compromissoId: null })).toBe(1);
    for (const tipo of ['CONTA', 'FATURA', 'VACINA', 'MESVERSARIO', 'FERIADO', 'CUIDADO'] as const)
      expect(quantos({ tipo, compromissoId: null })).toBe(0);
  });

  it('ignora o dia todo, o feito, o de outro dia e o próprio compromisso', () => {
    expect(quantos({ hora: null })).toBe(0);
    expect(quantos({ concluido: true })).toBe(0);
    expect(quantos({ data: '2026-12-23' })).toBe(0);
    expect(conflitosDe([dentista()], { ...novo, id: 'c1' })).toEqual([]);
    expect(conflitosDe([dentista()], { ...novo, id: 'c2' })).toHaveLength(1);
  });

  it('evento de vários dias conta só no dia e na hora em que começa', () => {
    const viagem = { tipo: 'GOOGLE', compromissoId: null, dataFim: '2026-12-27' } as const;
    expect(quantos(viagem)).toBe(1);
    expect(quantos({ ...viagem, data: '2026-12-23' })).toBe(0);
  });

  it('sem hora não há conflito', () => {
    expect(conflitosDe([dentista()], { ...novo, hora: null })).toEqual([]);
  });
});

describe('avisoDeConflito', () => {
  it('sem conflito não há aviso', () => {
    expect(avisoDeConflito([], false)).toBeNull();
  });

  it('diz qual é e a que horas', () => {
    expect(avisoDeConflito([dentista()], false)).toBe('Perto desse horário já tem "Dentista" às 10:30.');
  });

  it('diz todos quando há mais de um', () => {
    const outros = [dentista(), dentista({ titulo: 'Reunião', hora: '10:45:00' })];
    expect(avisoDeConflito(outros, false)).toBe('Perto desse horário já tem "Dentista" às 10:30 e "Reunião" às 10:45.');
  });

  it('no que se repete avisa que é na primeira data', () => {
    expect(avisoDeConflito([dentista()], true)).toBe(
      'Na primeira data, perto desse horário já tem "Dentista" às 10:30.',
    );
  });
});
