import { describe, expect, it } from 'vitest';
import { alertasDoSino, contagemDoSino, outrosAvisosDoSino, rotuloDoSino } from './sino';
import type { InsightDia } from '../../types/avisos';

const aviso = (id: string, prioridade?: number): InsightDia => ({
  id,
  tom: 'info',
  titulo: `Aviso ${id}`,
  texto: 'texto',
  prioridade,
  link: '/agenda',
});

describe('sino de alertas', () => {
  it('só mostra os urgentes, mantendo a ordem', () => {
    const lista = [aviso('a', 1), aviso('b', 2), aviso('c', 1), aviso('d', 3)];
    expect(alertasDoSino(lista).map((a) => a.id)).toEqual(['a', 'c']);
  });

  it('deixa de fora oportunidades, acompanhamentos, curiosidades e avisos sem prioridade', () => {
    expect(alertasDoSino([aviso('a', 2), aviso('b', 3), aviso('c', 4), aviso('d')])).toEqual([]);
  });

  it('os outros avisos são as oportunidades e os acompanhamentos, mantendo a ordem', () => {
    const lista = [aviso('a', 1), aviso('b', 2), aviso('c', 3), aviso('d', 2)];
    expect(outrosAvisosDoSino(lista).map((a) => a.id)).toEqual(['b', 'c', 'd']);
  });

  it('curiosidades e avisos sem prioridade não entram nos outros avisos', () => {
    expect(outrosAvisosDoSino([aviso('a', 4), aviso('b')])).toEqual([]);
  });

  it('lista vazia não tem alertas nem outros avisos', () => {
    expect(alertasDoSino([])).toEqual([]);
    expect(outrosAvisosDoSino([])).toEqual([]);
  });

  it('o selo some sem alertas e para em 9+', () => {
    expect(contagemDoSino(0)).toBeNull();
    expect(contagemDoSino(-1)).toBeNull();
    expect(contagemDoSino(1)).toBe('1');
    expect(contagemDoSino(9)).toBe('9');
    expect(contagemDoSino(10)).toBe('9+');
  });

  it('nome do botão para o leitor de tela', () => {
    expect(rotuloDoSino(0, true)).toBe('Alertas: carregando');
    expect(rotuloDoSino(0, false)).toBe('Alertas: nenhum');
    expect(rotuloDoSino(1, false)).toBe('Alertas: 1 novo');
    expect(rotuloDoSino(3, true)).toBe('Alertas: 3 novos');
  });
});
