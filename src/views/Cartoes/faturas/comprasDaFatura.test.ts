import { describe, expect, it } from 'vitest';
import type { ParcelaDaFatura } from '../../../types/cartoes';
import { formatCurrency } from '../../../utils/format';
import {
  estaFiltrando,
  filtrarCompras,
  maisRecentesPrimeiro,
  pessoasDasCompras,
  resumoDasCompras,
  textoSemCompras,
  type FiltroDasCompras,
} from './comprasDaFatura';

function compra(campos: Partial<ParcelaDaFatura> = {}): ParcelaDaFatura {
  return {
    compraId: 'c1',
    produto: 'Mercado',
    pessoa: 'Ana',
    dataCompra: '2026-03-01',
    dataParcela: '2026-03-10',
    numeroParcela: 1,
    numeroParcelas: 1,
    valor: 100,
    ...campos,
  };
}

const SEM_FILTRO: FiltroDasCompras = { busca: '', tipo: 'todas', pessoa: '' };

describe('maisRecentesPrimeiro', () => {
  it('ordena da compra mais nova para a mais antiga sem mexer na lista original', () => {
    const lista = [compra({ dataCompra: '2026-01-05' }), compra({ dataCompra: '2026-03-01' })];
    expect(maisRecentesPrimeiro(lista).map((c) => c.dataCompra)).toEqual(['2026-03-01', '2026-01-05']);
    expect(lista[0].dataCompra).toBe('2026-01-05');
  });
});

describe('pessoasDasCompras', () => {
  it('lista cada pessoa uma vez, em ordem alfabética', () => {
    expect(pessoasDasCompras([compra({ pessoa: 'Bia' }), compra(), compra({ pessoa: 'Bia' })])).toEqual(['Ana', 'Bia']);
  });
});

describe('estaFiltrando', () => {
  it('sem busca, pessoa nem tipo não está filtrando', () => {
    expect(estaFiltrando(SEM_FILTRO)).toBe(false);
  });

  it('qualquer filtro conta', () => {
    expect(estaFiltrando({ ...SEM_FILTRO, busca: 'x' })).toBe(true);
    expect(estaFiltrando({ ...SEM_FILTRO, pessoa: 'Ana' })).toBe(true);
    expect(estaFiltrando({ ...SEM_FILTRO, tipo: 'estornos' })).toBe(true);
  });
});

describe('filtrarCompras', () => {
  const lista = [
    compra({ compraId: 'a', produto: 'Farmácia São João' }),
    compra({ compraId: 'b', pessoa: 'Bia', numeroParcelas: 3 }),
    compra({ compraId: 'c', valor: -20 }),
  ];
  const ids = (filtro: FiltroDasCompras) => filtrarCompras(lista, filtro).map((c) => c.compraId);

  it('sem filtro traz tudo', () => {
    expect(ids(SEM_FILTRO)).toEqual(['a', 'b', 'c']);
  });

  it('busca no produto e na pessoa, sem acento e sem maiúsculas', () => {
    expect(ids({ ...SEM_FILTRO, busca: 'SAO joao' })).toEqual(['a']);
    expect(ids({ ...SEM_FILTRO, busca: 'bia' })).toEqual(['b']);
  });

  it('filtra pela pessoa e pelo tipo', () => {
    expect(ids({ ...SEM_FILTRO, pessoa: 'Bia' })).toEqual(['b']);
    expect(ids({ ...SEM_FILTRO, tipo: 'parceladas' })).toEqual(['b']);
    expect(ids({ ...SEM_FILTRO, tipo: 'estornos' })).toEqual(['c']);
  });
});

describe('resumoDasCompras', () => {
  it('sem filtro conta as parcelas', () => {
    expect(resumoDasCompras([compra(), compra()], [compra(), compra()], false)).toBe('2 parcelas');
  });

  it('filtrando mostra quantas sobraram e quanto somam', () => {
    expect(resumoDasCompras([compra()], [compra(), compra()], true)).toBe(`1 de 2 · ${formatCurrency(100)}`);
  });
});

describe('textoSemCompras', () => {
  it('fatura vazia e filtro sem resultado têm avisos diferentes', () => {
    expect(textoSemCompras([])).toBe('Nenhuma compra nesta fatura.');
    expect(textoSemCompras([compra()])).toBe('Nenhuma compra com esses filtros.');
  });
});
