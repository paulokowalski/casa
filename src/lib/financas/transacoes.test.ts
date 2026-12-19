import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import {
  acoesDaParcela,
  alternarFiltro,
  categoriaDe,
  composicaoDoMes,
  detalheNoCelular,
  ehUltimaParcela,
  filtrarTransacoes,
  quantidadeDeLancamentos,
  restanteDaParcela,
  selosDaParcela,
  temParcelas,
  textoSemTransacoes,
  totalDasParcelas,
} from './transacoes';
import { formatCurrency } from '../../utils/format';

const avista = (campos = {}) => parcela({ numeroParcela: 1, numeroTotalParcela: 1, ...campos });

describe('categoriaDe', () => {
  it('ignora espaços e caixa, e dá nome a quem não tem categoria', () => {
    expect(categoriaDe(parcela({ categoria: ' mercado ' }))).toBe('MERCADO');
    expect(categoriaDe(parcela({ categoria: undefined }))).toBe('SEM CATEGORIA');
  });
});

describe('ehUltimaParcela e temParcelas', () => {
  it('à vista não é última parcela nem tem parcelas; cancelada continua tendo', () => {
    expect(ehUltimaParcela(avista())).toBe(false);
    expect(ehUltimaParcela(parcela({ numeroParcela: 10, numeroTotalParcela: 10 }))).toBe(true);
    expect(temParcelas(avista())).toBe(false);
    expect(temParcelas(avista({ nomeCompra: 'TV [CANCELADA 1/6 DE 600,00]' }))).toBe(true);
  });
});

describe('filtrarTransacoes', () => {
  const lista = [
    avista({ id: 'a', nomeCompra: 'Padaria', categoria: 'Mercado ' }),
    parcela({ id: 'b', nomeCompra: 'TV', numeroParcela: 10, numeroTotalParcela: 10, categoria: 'Casa' }),
    avista({ id: 'c', nomeCompra: 'Estorno loja', valorParcela: -50 }),
    parcela({ id: 'd', nomeCompra: 'Sofá [CANCELADA 2/6 DE 600,00]', numeroParcela: 2, numeroTotalParcela: 2 }),
  ];
  const ids = (f: Parameters<typeof filtrarTransacoes>[1]) => filtrarTransacoes(lista, f).map((p) => p.id);

  it('sem filtros devolve tudo', () => expect(ids({})).toEqual(['a', 'b', 'c', 'd']));
  it('busca no nome, sem diferenciar caixa', () => expect(ids({ busca: ' tv ' })).toEqual(['b']));
  it('busca sem diferenciar acento, nos dois sentidos', () => {
    expect(ids({ busca: 'sofa' })).toEqual(['d']);
    expect(ids({ busca: 'PADARÍA' })).toEqual(['a']);
  });
  it('categoria com espaço sobrando ainda filtra', () => expect(ids({ categoria: 'MERCADO' })).toEqual(['a']));
  it('filtros rápidos', () => {
    expect(ids({ rapidos: ['parceladas'] })).toEqual(['b', 'd']);
    expect(ids({ rapidos: ['ultima'] })).toEqual(['b', 'd']);
    expect(ids({ rapidos: ['canceladas'] })).toEqual(['d']);
    expect(ids({ rapidos: ['estornos'] })).toEqual(['c']);
    expect(ids({ rapidos: ['parceladas', 'canceladas'] })).toEqual(['d']);
  });
});

describe('composicaoDoMes', () => {
  it('separa à vista e parcelado, com estorno e centavos fechados', () => {
    const c = composicaoDoMes([
      avista({ valorParcela: 0.1 }),
      avista({ valorParcela: 0.2 }),
      avista({ valorParcela: -0.05 }),
      parcela({ valorParcela: 16.7 }),
    ]);
    expect(c).toEqual({ total: 16.95, aVista: 0.25, qtdAVista: 3, parcelado: 16.7, qtdParcelas: 1 });
  });

  it('mês vazio dá zero', () => {
    expect(composicaoDoMes([])).toEqual({ total: 0, aVista: 0, qtdAVista: 0, parcelado: 0, qtdParcelas: 0 });
  });
});

describe('totalDasParcelas', () => {
  it('soma o valor de cada parcela, estornos negativos inclusive', () => {
    expect(totalDasParcelas([parcela({ valorParcela: 100 }), parcela({ valorParcela: -30 })])).toBe(70);
  });

  it('lista vazia soma zero', () => {
    expect(totalDasParcelas([])).toBe(0);
  });
});

describe('alternarFiltro', () => {
  it('liga o filtro desligado e desliga o ligado, sem mudar a lista recebida', () => {
    const atuais = ['parceladas'] as const;
    expect(alternarFiltro(atuais, 'estornos')).toEqual(['parceladas', 'estornos']);
    expect(alternarFiltro(atuais, 'parceladas')).toEqual([]);
    expect(atuais).toEqual(['parceladas']);
  });
});

describe('quantidadeDeLancamentos', () => {
  it('singular e plural', () => {
    expect(quantidadeDeLancamentos(0)).toBe('0 lançamentos');
    expect(quantidadeDeLancamentos(1)).toBe('1 lançamento');
    expect(quantidadeDeLancamentos(2)).toBe('2 lançamentos');
  });
});

describe('selosDaParcela', () => {
  it('compra comum não tem selo', () => {
    expect(selosDaParcela(avista(), false)).toEqual([]);
  });

  it('última parcela, estorno e recorrente', () => {
    expect(selosDaParcela(parcela({ numeroParcela: 10 }), true)).toEqual([
      { tom: 'success', texto: 'Última' },
      { tom: 'violet', texto: 'Recorrente' },
    ]);
    expect(selosDaParcela(avista({ valorParcela: -10 }), false)).toEqual([{ tom: 'success', texto: 'Estorno' }]);
  });

  it('cancelada mostra as pagas e esconde o selo de última', () => {
    expect(selosDaParcela(parcela({ numeroParcela: 10, nomeCompra: 'TV [CANCELADA 3/10]' }), false)).toEqual([
      { tom: 'error', texto: 'Cancelada 3/10' },
    ]);
  });
});

describe('acoesDaParcela', () => {
  it('compra à vista só edita e exclui', () => {
    expect(acoesDaParcela(avista())).toEqual(['editar', 'excluir']);
  });

  it('compra parcelada também mostra as parcelas e cancela', () => {
    expect(acoesDaParcela(parcela())).toEqual(['parcelas', 'editar', 'cancelar', 'excluir']);
  });
});

describe('detalheNoCelular', () => {
  it('junta cartão, categoria, data e parcela', () => {
    expect(detalheNoCelular(parcela({ nomeCartao: 'NUBANK', categoria: 'CASA' }))).toBe(
      'Nubank · Casa · 15/01/2026 · 2/10',
    );
  });

  it('deixa de fora a categoria vazia e a parcela da compra à vista', () => {
    expect(detalheNoCelular(avista({ nomeCartao: 'NUBANK', categoria: undefined }))).toBe('Nubank · 15/01/2026');
  });
});

describe('textoSemTransacoes', () => {
  it('diferencia o período vazio do filtro que escondeu tudo', () => {
    expect(textoSemTransacoes(0)).toBe('Nenhuma transação no período.');
    expect(textoSemTransacoes(3)).toBe('Nenhuma transação com esses filtros.');
  });
});

describe('restanteDaParcela', () => {
  it('mostra o que falta só nas compras parceladas', () => {
    expect(restanteDaParcela(parcela({ numeroTotalParcela: 10, valorFaltante: 900 }))).toBe(formatCurrency(900));
    expect(restanteDaParcela(avista({ valorFaltante: 0 }))).toBe('—');
  });
});
