import { describe, expect, it } from 'vitest';
import type { Foto, ItemLinhaDoTempo, Medicao, Registro } from '../../types/crescimento';
import {
  agruparPorMesDeVida,
  chaveDoItem,
  consultaDoFiltro,
  fotosParaMostrar,
  legendaDaFoto,
  textoDasMedidas,
  textoSemItens,
  tipoInicialDoFiltro,
} from './diario';

const medida = (valor: number, percentil: number | null = null) => ({ valor, z: null, percentil, faixa: null });
const medicao = (campos: Partial<Medicao> = {}) =>
  ({ id: 'm1', data: '2026-03-10', peso: null, comprimento: null, perimetro: null, ...campos }) as Medicao;
const registro = (campos: Partial<Registro> = {}) =>
  ({ id: 'r1', data: '2026-03-10', texto: null, ...campos }) as Registro;
const item = (mesDeVida: number, campos: Partial<ItemLinhaDoTempo> = {}) =>
  ({ mesDeVida, data: '2026-03-10', registro: null, medicao: null, ...campos }) as ItemLinhaDoTempo;
const fotos = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `f${i}` }) as Foto);

describe('consultaDoFiltro', () => {
  it('Tudo não filtra nada', () => {
    expect(consultaDoFiltro('TUDO')).toEqual({ tipo: null, soComFotos: false });
  });

  it('Com fotos pede só os que têm foto, de qualquer tipo', () => {
    expect(consultaDoFiltro('FOTOS')).toEqual({ tipo: null, soComFotos: true });
  });

  it('um tipo filtra por ele', () => {
    expect(consultaDoFiltro('PESAGEM')).toEqual({ tipo: 'PESAGEM', soComFotos: false });
  });
});

describe('tipoInicialDoFiltro', () => {
  it('registrar com o filtro de pesagem ou consulta já abre nesse tipo', () => {
    expect(tipoInicialDoFiltro('PESAGEM')).toBe('PESAGEM');
    expect(tipoInicialDoFiltro('CONSULTA')).toBe('CONSULTA');
  });

  it('nos outros filtros abre como momento', () => {
    expect(tipoInicialDoFiltro('TUDO')).toBe('MOMENTO');
    expect(tipoInicialDoFiltro('FOTOS')).toBe('MOMENTO');
    expect(tipoInicialDoFiltro('MOMENTO')).toBe('MOMENTO');
  });
});

describe('agruparPorMesDeVida', () => {
  it('junta os itens seguidos do mesmo mês, mantendo a ordem', () => {
    const grupos = agruparPorMesDeVida([item(3, { data: 'a' }), item(3, { data: 'b' }), item(2, { data: 'c' })]);
    expect(grupos.map((g) => [g.mes, g.itens.map((i) => i.data)])).toEqual([
      [3, ['a', 'b']],
      [2, ['c']],
    ]);
  });

  it('o mesmo mês separado por outro vira dois grupos', () => {
    expect(agruparPorMesDeVida([item(3), item(2), item(3)]).map((g) => g.mes)).toEqual([3, 2, 3]);
  });

  it('sem itens não há grupos', () => {
    expect(agruparPorMesDeVida([])).toEqual([]);
  });
});

describe('textoDasMedidas', () => {
  it('junta peso, comprimento e cabeça com o percentil', () => {
    const m = medicao({ peso: medida(5.2, 50), comprimento: medida(60, 15), perimetro: medida(40) });
    expect(textoDasMedidas(m)).toBe('5,200 kg P50 · 60 cm P15 · cabeça 40 cm');
  });

  it('deixa de fora o que não foi medido', () => {
    expect(textoDasMedidas(medicao({ comprimento: medida(60.5, 3) }))).toBe('60,5 cm P3');
  });

  it('sem medida nenhuma fica vazio', () => {
    expect(textoDasMedidas(medicao())).toBe('');
  });
});

describe('fotosParaMostrar', () => {
  it('uma foto aparece sozinha', () => {
    expect(fotosParaMostrar(fotos(1))).toEqual({ mostrar: fotos(1), resto: 0 });
  });

  it('até 4 aparecem todas', () => {
    expect(fotosParaMostrar(fotos(4))).toEqual({ mostrar: fotos(4), resto: 0 });
  });

  it('mais de 4 mostram 4 e contam o resto', () => {
    expect(fotosParaMostrar(fotos(7))).toEqual({ mostrar: fotos(4), resto: 3 });
  });

  it('sem fotos não mostra nada', () => {
    expect(fotosParaMostrar([])).toEqual({ mostrar: [], resto: 0 });
  });
});

describe('chaveDoItem', () => {
  it('é o id do registro ou, sem ele, o da medição', () => {
    expect(chaveDoItem(item(1, { registro: registro({ id: 'r9' }) }))).toBe('r9');
    expect(chaveDoItem(item(1, { medicao: medicao({ id: 'm9' }) }))).toBe('m9');
  });

  it('item sem registro e sem medição usa a data e o mês', () => {
    expect(chaveDoItem(item(4, { data: '2026-05-01' }))).toBe('2026-05-01-4');
  });
});

describe('legendaDaFoto', () => {
  it('é o texto do registro ou, sem texto, a data por extenso', () => {
    expect(legendaDaFoto(registro({ texto: 'Primeiro banho' }))).toBe('Primeiro banho');
    expect(legendaDaFoto(registro({ texto: null, data: '2026-03-10' }))).toBe('10 de março de 2026');
  });
});

describe('textoSemItens', () => {
  it('diferencia nada registrado ainda de nada com o filtro', () => {
    expect(textoSemItens('TUDO')).toBe('Nada registrado ainda.');
    expect(textoSemItens('FOTOS')).toBe('Nada registrado com este filtro.');
  });
});
