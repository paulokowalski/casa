import { describe, expect, it } from 'vitest';
import type { Album, Lugar } from '../../types/crescimento';
import { resumoDoAlbum, separarPrimeirasVezes, subtituloDoLugar, tamanhoDoNumero } from './paginaDoAlbum';

function lugar(campos: Partial<Lugar> = {}): Lugar {
  return {
    chave: 'm1',
    tipo: 'MESVERSARIO',
    titulo: '1 mês',
    numero: '1',
    unidade: 'mês',
    dataPrevista: null,
    situacao: 'FEITO',
    dias: null,
    registroId: null,
    data: null,
    texto: null,
    capa: null,
    quantidadeFotos: 0,
    pesoKg: null,
    ...campos,
  };
}

function album(campos: Partial<Album> = {}): Album {
  return {
    criancaId: 'c1',
    totalFotos: 3,
    mesversariosComFoto: 2,
    mesversariosPassados: 4,
    primeirasVezesFeitas: 1,
    chamada: null,
    mesversarios: [],
    primeirasVezes: [],
    especiais: [],
    ...campos,
  };
}

describe('subtituloDoLugar', () => {
  it('feito mostra a data e o peso', () => {
    expect(subtituloDoLugar(lugar({ data: '2026-03-10', pesoKg: 5.2 }))).toBe('10 mar 2026 · 5,200 kg');
  });

  it('feito sem peso mostra só a data', () => {
    expect(subtituloDoLugar(lugar({ data: '2026-03-10' }))).toBe('10 mar 2026');
  });

  it('futuro com dias diz quando chega', () => {
    expect(subtituloDoLugar(lugar({ situacao: 'FUTURO', dias: 5 }))).toBe('em 5 dias');
  });

  it('hoje chama para guardar', () => {
    expect(subtituloDoLugar(lugar({ situacao: 'HOJE' }))).toBe('é agora! Toque para guardar');
  });

  it('passado sem foto mostra a data prevista; sem data diz que ainda não', () => {
    expect(subtituloDoLugar(lugar({ situacao: 'PENDENTE', dataPrevista: '2026-02-10' }))).toBe(
      '10 fev 2026 · sem foto',
    );
    expect(subtituloDoLugar(lugar({ situacao: 'PENDENTE' }))).toBe('ainda não');
  });

  it('futuro sem dias cai na data prevista', () => {
    expect(subtituloDoLugar(lugar({ situacao: 'FUTURO', dataPrevista: '2026-02-10' }))).toBe('10 fev 2026 · sem foto');
  });
});

describe('resumoDoAlbum', () => {
  it('conta fotos, mêsversários e primeiras vezes', () => {
    expect(resumoDoAlbum(album())).toBe('3 fotos · 2 de 4 mêsversários com foto · 1 primeiras vezes');
  });

  it('uma foto fica no singular', () => {
    expect(resumoDoAlbum(album({ totalFotos: 1 }))).toBe('1 foto · 2 de 4 mêsversários com foto · 1 primeiras vezes');
  });
});

describe('separarPrimeirasVezes', () => {
  it('separa as feitas das que faltam, mantendo a ordem', () => {
    const a = lugar({ chave: 'a' });
    const b = lugar({ chave: 'b', situacao: 'FUTURO' });
    const c = lugar({ chave: 'c' });
    expect(separarPrimeirasVezes([a, b, c])).toEqual({ feitas: [a, c], faltam: [b] });
  });

  it('lista vazia não tem nenhuma', () => {
    expect(separarPrimeirasVezes([])).toEqual({ feitas: [], faltam: [] });
  });
});

describe('tamanhoDoNumero', () => {
  it('número com até dois dígitos é grande; maior fica menor', () => {
    expect(tamanhoDoNumero('12')).toBe('2.75rem');
    expect(tamanhoDoNumero('100')).toBe('2rem');
    expect(tamanhoDoNumero(null)).toBe('2.75rem');
  });
});
