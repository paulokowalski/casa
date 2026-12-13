import { describe, expect, it } from 'vitest';
import {
  escolhaAtual,
  lerEscolha,
  modoDaPagina,
  modoEfetivo,
  precisaRecarregar,
  quandoRecarregar,
} from './escolhaTema';

describe('escolha do tema', () => {
  it('lê o que foi guardado no aparelho', () => {
    expect(lerEscolha('claro')).toBe('claro');
    expect(lerEscolha('escuro')).toBe('escuro');
    expect(lerEscolha('sistema')).toBe('sistema');
  });

  it('sem nada guardado, ou com valor estranho, segue o sistema', () => {
    expect(lerEscolha(null)).toBe('sistema');
    expect(lerEscolha(undefined)).toBe('sistema');
    expect(lerEscolha('')).toBe('sistema');
    expect(lerEscolha('Escuro')).toBe('sistema');
    expect(lerEscolha('dark')).toBe('sistema');
  });

  it('claro e escuro valem sempre, qualquer que seja o sistema', () => {
    expect(modoEfetivo('claro', true)).toBe('claro');
    expect(modoEfetivo('escuro', false)).toBe('escuro');
  });

  it('"Sistema" acompanha o aparelho', () => {
    expect(modoEfetivo('sistema', true)).toBe('escuro');
    expect(modoEfetivo('sistema', false)).toBe('claro');
  });

  it('só recarrega a página quando o modo que vale muda', () => {
    expect(precisaRecarregar('claro', true, 'escuro')).toBe(true);
    expect(precisaRecarregar('escuro', false, 'escuro')).toBe(false);
    // já estava no escuro porque o sistema é escuro: escolher "Sistema" não muda nada
    expect(precisaRecarregar('sistema', true, 'escuro')).toBe(false);
    expect(precisaRecarregar('sistema', false, 'escuro')).toBe(true);
  });

  it('com a tela à vista, espera o app ir para o fundo antes de recarregar', () => {
    expect(quandoRecarregar(true, false)).toBe('ao-ocultar');
    expect(quandoRecarregar(true, true)).toBe('agora');
    expect(quandoRecarregar(false, true)).toBe('nunca');
    expect(quandoRecarregar(false, false)).toBe('nunca');
  });

  it('fora do navegador (testes) fica no escuro de sempre', () => {
    expect(modoDaPagina).toBe('escuro');
    expect(escolhaAtual()).toBe('sistema');
  });
});
