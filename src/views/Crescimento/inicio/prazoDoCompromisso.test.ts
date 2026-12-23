import { describe, expect, it } from 'vitest';
import { prazoDoCompromisso } from './prazoDoCompromisso';
import type { Compromisso } from '../../../types/crescimento';

const compromisso = (campos: Partial<Compromisso>): Compromisso => ({
  tipo: 'VACINA',
  data: '2026-12-10',
  dias: 0,
  atrasado: false,
  titulo: 'Vacina',
  detalhe: null,
  referencias: [],
  hora: null,
  realizada: false,
  ...campos,
});

describe('prazoDoCompromisso', () => {
  it.each([
    [{ dias: -40, atrasado: true }, 'atrasada'],
    [{ dias: -10 }, 'tomar agora'],
    [{ dias: 0 }, 'tomar agora'],
    [{ dias: 1 }, 'amanhã'],
    [{ dias: 12 }, 'em 12 dias'],
    [{ dias: 0, tipo: 'CONSULTA' as const }, 'hoje'],
    [{ dias: 3, tipo: 'CONSULTA' as const, hora: '14:30:00' }, 'em 3 dias às 14:30'],
    [{ dias: 0, tipo: 'MESVERSARIO' as const }, 'hoje'],
  ])('%j fica "%s"', (campos, esperado) => {
    expect(prazoDoCompromisso(compromisso(campos))).toBe(esperado);
  });
});
