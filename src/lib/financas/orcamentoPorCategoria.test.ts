import { describe, expect, it } from 'vitest';
import { lancamento, parcela } from '../../test/fabricas';
import { categoriasPorChave, comGrupo, dividirOrcamento } from './orcamentoPorCategoria';

const categorias = [
  { id: '1', nome: 'Mercado', grupo: 'ESSENCIAL' as const },
  { id: '2', nome: 'Assinaturas', grupo: 'ESTILO_DE_VIDA' as const },
  { id: '3', nome: 'Viagem', grupo: null },
];
const cadastro = categoriasPorChave(categorias);

describe('dividirOrcamento', () => {
  it('sem classificação, conta é essencial e cartão é estilo de vida', () => {
    const contas = [lancamento({ valor: 300, categoria: 'Viagem' }), lancamento({ valor: 50, categoria: null })];
    const parcelas = [parcela({ valorParcela: 120, categoria: 'Viagem' })];
    expect(dividirOrcamento(contas, parcelas, cadastro)).toEqual({
      essenciais: 350,
      estiloDeVida: 120,
      semClassificacao: 470,
    });
  });

  it('a classificação da categoria vale para a conta e para o cartão', () => {
    const contas = [lancamento({ valor: 40, categoria: 'Assinaturas' })];
    const parcelas = [parcela({ valorParcela: 200, categoria: 'Mercado' })];
    expect(dividirOrcamento(contas, parcelas, cadastro)).toEqual({
      essenciais: 200,
      estiloDeVida: 40,
      semClassificacao: 0,
    });
  });

  it('gasto sem categoria segue a classificação de Outros', () => {
    const outros = categoriasPorChave([{ id: '4', nome: 'Outros', grupo: 'ESTILO_DE_VIDA' }]);
    expect(dividirOrcamento([lancamento({ valor: 50, categoria: null })], [], outros)).toEqual({
      essenciais: 0,
      estiloDeVida: 50,
      semClassificacao: 0,
    });
  });

  it('a compra do cartão vem com a categoria em maiúsculas e segue a mesma classificação', () => {
    const cadastradas = categoriasPorChave([
      { id: '5', nome: 'Saúde', grupo: 'ESSENCIAL' },
      { id: '6', nome: 'Outros', grupo: 'ESSENCIAL' },
    ]);
    const parcelas = [
      parcela({ valorParcela: 70, categoria: 'SAÚDE' }),
      parcela({ valorParcela: 30, categoria: 'OUTROS' }),
      parcela({ valorParcela: 5, categoria: '' }),
    ];
    expect(dividirOrcamento([], parcelas, cadastradas)).toEqual({
      essenciais: 105,
      estiloDeVida: 0,
      semClassificacao: 0,
    });
  });

  it('estorno desconta do grupo da categoria', () => {
    const parcelas = [
      parcela({ valorParcela: 200, categoria: 'Mercado' }),
      parcela({ valorParcela: -30, categoria: 'Mercado' }),
    ];
    expect(dividirOrcamento([], parcelas, cadastro).essenciais).toBe(170);
  });

  it('mês sem gastos fica zerado', () => {
    expect(dividirOrcamento([], [], cadastro)).toEqual({ essenciais: 0, estiloDeVida: 0, semClassificacao: 0 });
  });
});

describe('comGrupo', () => {
  it('troca só o grupo da categoria pedida', () => {
    expect(comGrupo(categorias, '3', 'ESSENCIAL').map((c) => c.grupo)).toEqual([
      'ESSENCIAL',
      'ESTILO_DE_VIDA',
      'ESSENCIAL',
    ]);
    expect(comGrupo(categorias, '1', null)[0].grupo).toBeNull();
    expect(categorias[0].grupo).toBe('ESSENCIAL');
  });
});
