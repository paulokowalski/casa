import { describe, expect, it } from 'vitest';
import {
  adicionarSemRepetir,
  avisoDeFotosDemais,
  direcaoDoDeslize,
  fotoAnterior,
  proximaFoto,
  tirarFoto,
  usarComoCapa,
} from './navegacaoDasFotos';
import type { Foto } from '../../types/crescimento';

const foto = (id: string) => ({ id }) as Foto;
const ids = (fotos: Foto[]) => fotos.map((f) => f.id);

describe('fotoAnterior e proximaFoto', () => {
  it('andam uma foto', () => {
    expect(fotoAnterior(2)).toBe(1);
    expect(proximaFoto(1, 3)).toBe(2);
  });

  it('param na primeira e na última', () => {
    expect(fotoAnterior(0)).toBe(0);
    expect(proximaFoto(2, 3)).toBe(2);
  });
});

describe('direcaoDoDeslize', () => {
  it('para a esquerda vai para a próxima e para a direita volta', () => {
    expect(direcaoDoDeslize({ x: 200, y: 100 }, { x: 100, y: 110 })).toBe('proxima');
    expect(direcaoDoDeslize({ x: 100, y: 100 }, { x: 200, y: 90 })).toBe('anterior');
  });

  it('movimento curto ou mais vertical não troca de foto', () => {
    expect(direcaoDoDeslize({ x: 100, y: 100 }, { x: 140, y: 100 })).toBeNull();
    expect(direcaoDoDeslize({ x: 100, y: 100 }, { x: 170, y: 200 })).toBeNull();
  });

  it('exatamente 50 px já conta', () => {
    expect(direcaoDoDeslize({ x: 100, y: 100 }, { x: 150, y: 100 })).toBe('anterior');
  });
});

describe('fotos do registro', () => {
  it('tirarFoto tira só a escolhida', () => {
    expect(ids(tirarFoto([foto('a'), foto('b')], 'a'))).toEqual(['b']);
  });

  it('usarComoCapa põe a foto no fim da lista', () => {
    const a = foto('a');
    expect(ids(usarComoCapa([a, foto('b'), foto('c')], a))).toEqual(['b', 'c', 'a']);
  });

  it('adicionarSemRepetir acrescenta no fim e ignora a que já está', () => {
    expect(ids(adicionarSemRepetir([foto('a')], foto('b')))).toEqual(['a', 'b']);
    expect(ids(adicionarSemRepetir([foto('a')], foto('a')))).toEqual(['a']);
  });
});

describe('avisoDeFotosDemais', () => {
  it('deixa enviar até completar 30 fotos', () => {
    expect(avisoDeFotosDemais(0, 30)).toBeNull();
    expect(avisoDeFotosDemais(25, 5)).toBeNull();
  });

  it('avisa quantas ainda cabem quando passa de 30', () => {
    expect(avisoDeFotosDemais(0, 200)).toBe('Cada registro pode ter até 30 fotos. Escolha no máximo 30.');
    expect(avisoDeFotosDemais(28, 3)).toBe('Cada registro pode ter até 30 fotos. Escolha no máximo 2.');
  });

  it('avisa que não cabe mais nenhuma quando já tem 30', () => {
    expect(avisoDeFotosDemais(30, 1)).toBe('Cada registro pode ter até 30 fotos. Tire alguma para pôr outra.');
  });
});
