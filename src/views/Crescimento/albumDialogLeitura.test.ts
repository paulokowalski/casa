import { describe, expect, it } from 'vitest';
import type { Registro } from '../../types/crescimento';
import { formComRegistro, podeGuardar } from './albumDialog';

const form = { titulo: 'Praia', data: '2026-01-01', legenda: '', peso: '5,2' };
const registro = (campos: Partial<Registro> = {}) =>
  ({ data: '2026-03-10', texto: 'Primeiro sorriso', medicao: null, ...campos }) as Registro;

describe('formComRegistro', () => {
  it('traz data, legenda e peso do registro guardado', () => {
    const r = registro({ medicao: { peso: { valor: 6.25 } } as Registro['medicao'] });
    expect(formComRegistro(form, r)).toEqual({
      titulo: 'Praia',
      data: '2026-03-10',
      legenda: 'Primeiro sorriso',
      peso: '6,25',
    });
  });

  it('registro sem texto deixa a legenda vazia e sem peso mantém o do formulário', () => {
    expect(formComRegistro(form, registro({ texto: null }))).toEqual({ ...form, data: '2026-03-10', legenda: '' });
  });
});

describe('podeGuardar', () => {
  const base = { travado: false, carregando: false, temFotos: true, pesoInvalido: false };

  it('com fotos, sem peso inválido e sem nada em andamento', () => {
    expect(podeGuardar(base)).toBe(true);
  });

  it('não guarda sem fotos, com peso inválido, carregando ou travado', () => {
    expect(podeGuardar({ ...base, temFotos: false })).toBe(false);
    expect(podeGuardar({ ...base, pesoInvalido: true })).toBe(false);
    expect(podeGuardar({ ...base, carregando: true })).toBe(false);
    expect(podeGuardar({ ...base, travado: true })).toBe(false);
  });
});
