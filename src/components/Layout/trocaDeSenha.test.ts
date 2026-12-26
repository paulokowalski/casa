import { describe, expect, it } from 'vitest';
import { errosDaTroca, trocaCompleta } from './trocaDeSenha';

const form = (campos: object = {}) => ({
  atual: 'senha-antiga',
  nova: 'senha-nova-1',
  repetida: 'senha-nova-1',
  ...campos,
});

describe('troca da própria senha', () => {
  it('certa não tem erro e libera o botão', () => {
    expect(errosDaTroca(form())).toEqual({});
    expect(trocaCompleta(form())).toBe(true);
  });

  it.each(['atual', 'nova', 'repetida'])('sem o campo %s o botão não libera, sem acusar erro', (campo) => {
    expect(errosDaTroca(form({ [campo]: '' }))).toEqual({});
    expect(trocaCompleta(form({ [campo]: '' }))).toBe(false);
  });

  it('a nova vai de 8 a 72', () => {
    const com = (nova: string) => form({ nova, repetida: nova });
    expect(trocaCompleta(com('a'.repeat(7)))).toBe(false);
    expect(errosDaTroca(com('a'.repeat(7)))).toEqual({});
    expect(trocaCompleta(com('a'.repeat(8)))).toBe(true);
    expect(trocaCompleta(com('a'.repeat(72)))).toBe(true);
    expect(errosDaTroca(com('a'.repeat(73)))).toHaveProperty('nova');
    expect(trocaCompleta(com('a'.repeat(73)))).toBe(false);
  });

  it('acento conta por dois no tamanho máximo', () => {
    const nova = 'á'.repeat(37);
    expect(errosDaTroca(form({ nova, repetida: nova }))).toHaveProperty('nova');
  });

  it('a nova não pode ser igual à atual', () => {
    const igual = form({ atual: 'senha-nova-1' });
    expect(errosDaTroca(igual)).toEqual({ nova: 'Igual à senha atual' });
    expect(trocaCompleta(igual)).toBe(false);
  });

  it('a repetida só acusa diferença quando não é o começo da nova', () => {
    expect(errosDaTroca(form({ repetida: 'senha-n' }))).toEqual({});
    expect(trocaCompleta(form({ repetida: 'senha-n' }))).toBe(false);
    expect(errosDaTroca(form({ repetida: 'senha-x' }))).toEqual({ repetida: 'Diferente da nova senha' });
    expect(errosDaTroca(form({ repetida: 'senha-nova-12' }))).toEqual({ repetida: 'Diferente da nova senha' });
  });
});
