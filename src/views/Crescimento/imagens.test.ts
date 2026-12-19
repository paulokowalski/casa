import { describe, expect, it } from 'vitest';
import { fotosParaAdiantar, proporcaoFoto, srcDoVisor, srcSetFoto } from './imagens';
import type { Foto } from '../../types/crescimento';

const foto = (id: string) =>
  ({
    id,
    urls: { mini: `/f/${id}?v=MINI`, media: `/f/${id}?v=MEDIA`, original: `/f/${id}?v=ORIGINAL` },
  }) as Foto;

describe('srcSetFoto', () => {
  it('oferece a miniatura e a média, com a largura de cada uma', () => {
    expect(srcSetFoto(foto('a'))).toBe('/f/a?v=MINI 480w, /f/a?v=MEDIA 1600w');
  });
});

describe('srcDoVisor', () => {
  it('mostra a miniatura enquanto a média não carregou', () => {
    expect(srcDoVisor(foto('a'), null)).toBe('/f/a?v=MINI');
  });

  it('mostra a média depois que ela carregou', () => {
    expect(srcDoVisor(foto('a'), '/f/a?v=MEDIA')).toBe('/f/a?v=MEDIA');
  });

  it('ao trocar de foto, volta para a miniatura da nova até a média dela carregar', () => {
    expect(srcDoVisor(foto('b'), '/f/a?v=MEDIA')).toBe('/f/b?v=MINI');
  });
});

describe('fotosParaAdiantar', () => {
  const fotos = [foto('a'), foto('b'), foto('c')];

  it('no meio, adianta a anterior e a seguinte', () => {
    expect(fotosParaAdiantar(fotos, 1)).toEqual(['/f/c?v=MEDIA', '/f/a?v=MEDIA']);
  });

  it('na primeira, só a seguinte', () => {
    expect(fotosParaAdiantar(fotos, 0)).toEqual(['/f/b?v=MEDIA']);
  });

  it('na última, só a anterior', () => {
    expect(fotosParaAdiantar(fotos, 2)).toEqual(['/f/b?v=MEDIA']);
  });

  it('com uma foto só, ou nenhuma, nada a adiantar', () => {
    expect(fotosParaAdiantar([foto('a')], 0)).toEqual([]);
    expect(fotosParaAdiantar([], 0)).toEqual([]);
  });

  it('índice fora da lista não adianta nada inexistente', () => {
    expect(fotosParaAdiantar(fotos, 5)).toEqual([]);
  });
});

describe('proporcaoFoto', () => {
  const comTamanho = (largura: number, altura: number) => ({ ...foto('a'), largura, altura }) as Foto;

  it('largura dividida pela altura', () => {
    expect(proporcaoFoto(comTamanho(40, 30))).toBeCloseTo(4 / 3);
  });

  it('foto em pé fica abaixo de 1', () => {
    expect(proporcaoFoto(comTamanho(30, 60))).toBe(0.5);
  });

  it('sem tamanho conhecido (zero), quadrada', () => {
    expect(proporcaoFoto(comTamanho(0, 30))).toBe(1);
    expect(proporcaoFoto(comTamanho(40, 0))).toBe(1);
  });

  it('tamanho negativo ou ausente, quadrada', () => {
    expect(proporcaoFoto(comTamanho(-40, 30))).toBe(1);
    expect(proporcaoFoto(foto('a'))).toBe(1);
  });
});
