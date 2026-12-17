import { describe, expect, it } from 'vitest';
import { conta } from '../../test/fabricas';
import { formInicial } from './formConta';

describe('formInicial', () => {
  it('conta nova: todo mês, vence dia 10, da pessoa e do mês escolhidos na tela', () => {
    expect(formInicial(null, 7, '2026-12')).toEqual({
      tipo: 'RECORRENTE',
      descricao: '',
      categoriaId: '',
      pessoaId: '7',
      valor: '',
      dia: '10',
      inicio: '2026-12',
      fim: '',
      parcelaAtual: '1',
      totalParcelas: '',
      juros: '',
      valorVariavel: false,
      debitoAutomatico: false,
    });
  });

  it('conta nova sem pessoa escolhida deixa a pessoa vazia', () => {
    expect(formInicial(null, undefined, '2026-12').pessoaId).toBe('');
  });

  it('parcelada: preenche com os dados dela, juros com vírgula e sem o último mês', () => {
    const f = formInicial(
      conta({
        tipo: 'PARCELADA',
        descricao: 'Financiamento do carro',
        categoriaId: 'cat-1',
        pessoaId: 3,
        valor: 1234.5,
        diaVencimento: 5,
        competenciaInicio: '2026-01',
        competenciaFim: '2026-12',
        parcelaInicial: 4,
        totalParcelas: 48,
        jurosMes: 1.25,
        valorVariavel: true,
        debitoAutomatico: true,
      }),
      7,
      '2026-12',
    );
    expect(f).toEqual({
      tipo: 'PARCELADA',
      descricao: 'Financiamento do carro',
      categoriaId: 'cat-1',
      pessoaId: '3',
      valor: '1.234,50',
      dia: '5',
      inicio: '2026-01',
      fim: '',
      parcelaAtual: '4',
      totalParcelas: '48',
      juros: '1,25',
      valorVariavel: true,
      debitoAutomatico: true,
    });
  });

  it('recorrente: mostra o último mês quando tem e deixa vazio quando não tem', () => {
    expect(formInicial(conta({ tipo: 'RECORRENTE', competenciaFim: '2027-03' }), 7, '2026-12').fim).toBe('2027-03');
    expect(formInicial(conta({ tipo: 'RECORRENTE', competenciaFim: null }), 7, '2026-12').fim).toBe('');
  });

  it('sem parcela inicial, total nem juros: parcela 1 e os outros vazios', () => {
    const f = formInicial(
      conta({ tipo: 'UNICA', parcelaInicial: null, totalParcelas: null, jurosMes: null }),
      7,
      '2026-12',
    );
    expect([f.parcelaAtual, f.totalParcelas, f.juros, f.fim]).toEqual(['1', '', '', '']);
  });

  it('juros zero fica vazio, como sem juros', () => {
    expect(formInicial(conta({ jurosMes: 0 }), 7, '2026-12').juros).toBe('');
  });
});
