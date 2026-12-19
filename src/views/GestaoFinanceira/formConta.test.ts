import { describe, expect, it } from 'vitest';
import { conta } from '../../test/fabricas';
import { formatCurrency } from '../../utils/format';
import { formInicial, resumoDaConta, validarConta, type FormConta } from './formConta';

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

const form = (campos: Partial<FormConta> = {}): FormConta => ({ ...formInicial(null, 7, '2026-11'), ...campos });

describe('resumoDaConta', () => {
  it('sem o primeiro mês não há resumo', () => {
    expect(resumoDaConta(form({ inicio: '' }))).toBeNull();
  });

  it('todo mês sem fim', () => {
    expect(resumoDaConta(form())).toEqual({
      titulo: 'Lançada todo mês, sem data para acabar',
      texto:
        'Aparece em todos os meses a partir de novembro/2026. Para encerrar, informe o último mês ou exclua a conta.',
    });
  });

  it('todo mês com o último mês, virando o ano', () => {
    expect(resumoDaConta(form({ fim: '2027-02' }))).toEqual({
      titulo: 'Lançada todo mês, de novembro/2026 a fevereiro/2027',
      texto: 'Depois do último mês ela some da lista.',
    });
  });

  it('uma vez', () => {
    expect(resumoDaConta(form({ tipo: 'UNICA' }))).toEqual({
      titulo: 'Lançada só em novembro/2026',
      texto: 'Entra no total do mês e na lista de contas a pagar.',
    });
  });

  it('parcelada desde a primeira, com o total pelo valor da parcela', () => {
    expect(resumoDaConta(form({ tipo: 'PARCELADA', totalParcelas: '3', valor: '100,00' }))).toEqual({
      titulo: 'Serão lançadas 3 parcelas, de novembro/2026 a janeiro/2027',
      texto: `Parcelas 1 a 3 · total de ${formatCurrency(300)}.`,
    });
  });

  it('parcelada já em andamento conta só as que faltam e avisa das pagas', () => {
    expect(resumoDaConta(form({ tipo: 'PARCELADA', parcelaAtual: '24', totalParcelas: '24' }))).toEqual({
      titulo: 'Serão lançadas 1 parcela, de novembro/2026 a novembro/2026',
      texto: 'Parcelas 24 a 24 · as 23 já pagas não entram nos meses anteriores.',
    });
  });

  it('parcelada sem total ou com a parcela atual depois do total não tem resumo', () => {
    expect(resumoDaConta(form({ tipo: 'PARCELADA', totalParcelas: '' }))).toBeNull();
    expect(resumoDaConta(form({ tipo: 'PARCELADA', parcelaAtual: '5', totalParcelas: '4' }))).toBeNull();
  });
});

describe('validarConta', () => {
  const valida = (campos: Partial<FormConta> = {}) => form({ descricao: 'Internet', valor: '120,00', ...campos });

  it('todo mês vira os dados da API, sem fim, parcelas e juros', () => {
    expect(validarConta(valida({ descricao: '  Internet  ' }))).toEqual({
      dados: {
        pessoaId: 7,
        categoriaId: null,
        descricao: 'Internet',
        tipo: 'RECORRENTE',
        valor: 120,
        diaVencimento: 10,
        competenciaInicio: '2026-11',
        competenciaFim: null,
        parcelaInicial: null,
        totalParcelas: null,
        jurosMes: null,
        valorVariavel: false,
        debitoAutomatico: false,
      },
    });
  });

  it('todo mês com o último mês e a categoria', () => {
    const r = validarConta(valida({ fim: '2027-03', categoriaId: 'cat-1' }));
    expect(r).toMatchObject({ dados: { competenciaFim: '2027-03', categoriaId: 'cat-1' } });
  });

  it('o último mês só vale para todo mês', () => {
    expect(validarConta(valida({ tipo: 'UNICA', fim: '2027-03' }))).toMatchObject({ dados: { competenciaFim: null } });
  });

  it('parcelada leva parcelas e juros com vírgula', () => {
    expect(
      validarConta(valida({ tipo: 'PARCELADA', parcelaAtual: '24', totalParcelas: '48', juros: '1,49' })),
    ).toMatchObject({ dados: { parcelaInicial: 24, totalParcelas: 48, jurosMes: 1.49 } });
  });

  it('juros zerado não vai', () => {
    expect(validarConta(valida({ tipo: 'PARCELADA', totalParcelas: '10', juros: '0' }))).toMatchObject({
      dados: { jurosMes: null },
    });
  });

  it('dia do vencimento fica entre 1 e 31', () => {
    expect(validarConta(valida({ dia: '40' }))).toMatchObject({ dados: { diaVencimento: 31 } });
    expect(validarConta(valida({ dia: '' }))).toMatchObject({ dados: { diaVencimento: 1 } });
    expect(validarConta(valida({ dia: '-3' }))).toMatchObject({ dados: { diaVencimento: 1 } });
  });

  it('cada campo obrigatório que falta tem a sua mensagem', () => {
    expect(validarConta(valida({ descricao: '   ' }))).toEqual({ erro: 'Informe a descrição.' });
    expect(validarConta(valida({ valor: '' }))).toEqual({ erro: 'Informe o valor.' });
    expect(validarConta(valida({ valor: '0,00' }))).toEqual({ erro: 'Informe o valor.' });
    expect(validarConta(valida({ pessoaId: '' }))).toEqual({ erro: 'Selecione a pessoa.' });
  });

  it('parcelada com parcelas que não fecham', () => {
    const erro = { erro: 'Confira a parcela atual e o total de parcelas.' };
    expect(validarConta(valida({ tipo: 'PARCELADA', totalParcelas: '' }))).toEqual(erro);
    expect(validarConta(valida({ tipo: 'PARCELADA', parcelaAtual: '5', totalParcelas: '4' }))).toEqual(erro);
  });
});
