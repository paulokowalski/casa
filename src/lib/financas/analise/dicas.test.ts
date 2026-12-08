import { describe, expect, it } from 'vitest';
import { mesIdx } from '../parcelas';
import { gerarDicas, type EntradaDicas } from './dicas';

const REF = mesIdx({ ano: 2026, mes: 12 });

function entrada(campos: Partial<EntradaDicas> = {}): EntradaDicas {
  return {
    totalMes: 1000,
    pctParcelado: 0.1,
    comprometidoFuturo: 0,
    categorias: [],
    recorrentes: [],
    totalRecorrente: 0,
    pequenas: { qtd: 0, total: 0 },
    fimDeSemana: 0,
    pctFimDeSemana: 0,
    projecao12: Array.from({ length: 12 }, (_, i) => ({ idx: REF + i, rotulo: '', valor: 0, libera: 0 })),
    terminos: {},
    ...campos,
  };
}

const ids = (e: EntradaDicas) => gerarDicas(e).map((d) => d.id);

describe('gerarDicas', () => {
  it('sem nada fora do padrão dá a dica positiva; sem gasto, nenhuma', () => {
    expect(ids(entrada())).toEqual(['ok']);
    expect(ids(entrada({ totalMes: 0 }))).toEqual([]);
  });

  it('categoria só vira dica acima de 15% e de R$ 50 da média, no máximo duas', () => {
    const categorias = [
      { nome: 'MERCADO', valor: 600, media: 400, delta: 0.5 },
      { nome: 'CASA', valor: 540, media: 500, delta: 0.08 },
      { nome: 'LAZER', valor: 90, media: 50, delta: 0.8 },
      { nome: 'FARMACIA', valor: 300, media: 200, delta: 0.5 },
      { nome: 'PET', valor: 900, media: 700, delta: 0.29 },
      { nome: 'NOVA', valor: 100, media: null, delta: null },
    ];
    const dicas = gerarDicas(entrada({ categorias }));
    expect(dicas.map((d) => [d.id, d.economia])).toEqual([
      ['cat-MERCADO', 200],
      ['cat-PET', 200],
    ]);
    expect(dicas[0].titulo).toBe('Mercado subiu 50%');
  });

  it('ordena pela maior economia e deixa as sem valor no fim', () => {
    const dicas = gerarDicas(
      entrada({
        recorrentes: [{ nome: 'STREAMING', valorMensal: 30, meses: 4 }],
        totalRecorrente: 30,
        pequenas: { qtd: 6, total: 180 },
        fimDeSemana: 500,
        pctFimDeSemana: 0.5,
        pctParcelado: 0.45,
        comprometidoFuturo: 4000,
      }),
    );
    expect(dicas.map((d) => [d.id, d.economia])).toEqual([
      ['pequenas', 90],
      ['fds', 75],
      ['recorrentes', 10],
      ['parcelado', null],
    ]);
  });

  it('poucas compras pequenas ou fim de semana leve não viram dica', () => {
    expect(ids(entrada({ pequenas: { qtd: 4, total: 150 } }))).toEqual(['ok']);
    expect(ids(entrada({ fimDeSemana: 90, pctFimDeSemana: 0.9 }))).toEqual(['ok']);
  });

  it('sugere segurar parcelamentos até o mês que mais libera nos próximos 6', () => {
    const projecao12 = entrada().projecao12.map((p, i) => ({ ...p, libera: i === 3 ? 250 : i === 8 ? 900 : 0 }));
    const terminos = { [REF + 2]: [{ nome: 'Sofa', valorParcela: 250 }] };
    const [dica] = gerarDicas(entrada({ pctParcelado: 0.3, projecao12, terminos }));
    expect(dica).toMatchObject({ id: 'segurar', economia: null, destaque: true });
    expect(dica.titulo).toBe('Segure novos parcelamentos até março/2027');
    expect(dica.descricao).toContain('terminam Sofa');
  });
});
