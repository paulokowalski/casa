import { describe, expect, it } from 'vitest';
import { itemAgenda } from '../test/fabricas';
import { podeMarcar, seRepete, ultimoDia } from './itemDaAgenda';

describe('ultimoDia', () => {
  it('é o fim do período ou o próprio dia', () => {
    expect(ultimoDia(itemAgenda({ data: '2026-12-12' }))).toBe('2026-12-12');
    expect(ultimoDia(itemAgenda({ data: '2026-12-30', dataFim: '2027-01-02' }))).toBe('2027-01-02');
  });
});

describe('seRepete', () => {
  it('só com uma repetição escolhida', () => {
    expect(seRepete(itemAgenda({ repeticao: 'SEMANAL' }))).toBe(true);
    expect(seRepete(itemAgenda({ repeticao: 'NAO' }))).toBe(false);
    expect(seRepete(itemAgenda({ repeticao: undefined }))).toBe(false);
  });
});

describe('podeMarcar', () => {
  it('só o compromisso próprio que não se repete', () => {
    expect(podeMarcar(itemAgenda())).toBe(true);
    expect(podeMarcar(itemAgenda({ repeticao: undefined }))).toBe(true);
    expect(podeMarcar(itemAgenda({ repeticao: 'ANUAL' }))).toBe(false);
    expect(podeMarcar(itemAgenda({ compromissoId: null, tipo: 'CONTA' }))).toBe(false);
  });
});
