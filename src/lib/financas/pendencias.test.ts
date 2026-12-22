import { describe, expect, it } from 'vitest';
import { fatura, lancamento } from '../../test/fabricas';
import {
  atrasadasEm,
  linkDaPendencia,
  pendenciasDe,
  periodoDasPendencias,
  semAsMarcadas,
  type Pendencia,
} from './pendencias';

const chaves = (lista: Pendencia[]) => lista.map((p) => p.chave);

describe('periodoDasPendencias', () => {
  it('vai de 12 meses antes até o mês seguinte', () => {
    expect(periodoDasPendencias(new Date(2026, 11, 22))).toEqual({ de: '2025-12', ate: '2027-01' });
    expect(periodoDasPendencias(new Date(2027, 0, 5))).toEqual({ de: '2026-01', ate: '2027-02' });
  });
});

describe('pendenciasDe', () => {
  it('junta contas e faturas não pagas por vencimento', () => {
    const lista = pendenciasDe(
      [lancamento({ id: 'b', contaId: 'cb', vencimento: '2026-12-20', competencia: '2026-12', valor: 80 })],
      [fatura({ cartaoId: 'azul', cartao: 'AZUL', competencia: '2026-11', vencimento: '2026-11-10', total: 900 })],
    );
    expect(lista).toEqual([
      {
        chave: 'fatura-azul-2026-11',
        tipo: 'fatura',
        descricao: 'Fatura AZUL',
        valor: 900,
        vencimento: '2026-11-10',
        semVencimento: false,
        competencia: '2026-11',
        alvo: { cartaoId: 'azul' },
      },
      {
        chave: 'conta-b',
        tipo: 'conta',
        descricao: 'Luz',
        valor: 80,
        vencimento: '2026-12-20',
        semVencimento: false,
        competencia: '2026-12',
        alvo: { lancamentoId: 'b', contaId: 'cb' },
      },
    ]);
  });

  it('fatura de cartão sem dia conta o último dia do mês', () => {
    const [p] = pendenciasDe([], [fatura({ competencia: '2027-02', vencimento: null })]);
    expect(p).toMatchObject({ vencimento: '2027-02-28', semVencimento: true });
  });

  it('pagas, zeradas e negativas ficam fora', () => {
    const lancamentos = [lancamento({ id: 'paga', paga: true }), lancamento({ id: 'zero', valor: 0 })];
    const faturas = [fatura({ paga: true }), fatura({ total: 0 }), fatura({ total: -20 })];
    expect(pendenciasDe(lancamentos, faturas)).toEqual([]);
  });
});

describe('atrasadasEm', () => {
  it('conta de novembro aparece em dezembro; a que vence hoje ainda não está atrasada', () => {
    const lista = pendenciasDe(
      [
        lancamento({ id: 'nov', vencimento: '2026-11-20' }),
        lancamento({ id: 'hoje', vencimento: '2026-12-01' }),
        lancamento({ id: 'futura', vencimento: '2027-01-10' }),
      ],
      [],
    );
    expect(chaves(atrasadasEm(lista, '2026-12-01'))).toEqual(['conta-nov']);
  });
});

describe('linkDaPendencia', () => {
  const [p] = pendenciasDe([lancamento({ competencia: '2026-11' })], []);

  it('abre Finanças no mês e na pessoa da conta', () => {
    expect(linkDaPendencia(p, 7)).toBe('/gestao-financeira?ano=2026&mes=11&pessoa=7');
  });

  it('sem pessoa abre só o mês', () => {
    expect(linkDaPendencia(p, null)).toBe('/gestao-financeira?ano=2026&mes=11');
  });
});

describe('semAsMarcadas', () => {
  const lista = pendenciasDe([lancamento({ id: 'a' }), lancamento({ id: 'b' })], []);

  it('esconde enquanto a API não confirma, em qualquer leitura', () => {
    expect(chaves(semAsMarcadas(lista, { 'conta-a': null }, 9))).toEqual(['conta-b']);
  });

  it('depois de confirmar, esconde só até a leitura que já traz o pagamento', () => {
    expect(chaves(semAsMarcadas(lista, { 'conta-a': 4 }, 3))).toEqual(['conta-b']);
    expect(chaves(semAsMarcadas(lista, { 'conta-a': 4 }, 4))).toEqual(['conta-a', 'conta-b']);
  });
});
