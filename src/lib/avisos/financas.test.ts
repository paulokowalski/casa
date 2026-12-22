import { describe, expect, it } from 'vitest';
import type { DadosDoMes } from '../financas/dadosDoMes';
import { pendenciasDe } from '../financas/pendencias';
import type { FinancasHome } from '../../hooks/useFinancasHome';
import type { Fatura, Lancamento } from '../../types/contas';
import { fatura, lancamento, parcela } from '../../test/fabricas';
import { avisosFinancas } from './financas';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const AGORA = new Date(2026, 2, 8, 12);

const conta = (id: string, vencimento: string, campos: Partial<Lancamento> = {}): Lancamento =>
  lancamento({ id, vencimento, competencia: vencimento.slice(0, 7), descricao: `Conta ${id}`, ...campos });

function financas(lancamentos: Lancamento[], faturas: Fatura[] = [], campos: Partial<FinancasHome> = {}): FinancasHome {
  return {
    temPessoa: true,
    pessoaId: 7,
    estado: 'ok',
    pendencias: pendenciasDe(lancamentos, faturas),
    proximo: { ano: 2026, mes: 4, dados: null, visao: null },
    ...campos,
  };
}

const comParcelas = (parcelasCartao: DadosDoMes['parcelasCartao']): Partial<FinancasHome> => ({
  proximo: { ano: 2026, mes: 4, dados: { parcelasCartao } as DadosDoMes, visao: null },
});

const avisos = (f: FinancasHome, agora = AGORA) => avisosFinancas(f, agora);
const ids = (f: FinancasHome, agora = AGORA) => avisos(f, agora).map((a) => a.id);

describe('avisosFinancas', () => {
  it('sem pendência não avisa nada', () => {
    expect(avisos(financas([]))).toEqual([]);
  });

  it('conta atrasada de um mês anterior é urgente, abre o mês dela e pode ser marcada', () => {
    const f = financas([conta('a', '2026-01-05')]);
    const [aviso] = avisos(f);
    expect(aviso).toMatchObject({
      id: 'atrasada-conta-a',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: '/gestao-financeira?ano=2026&mes=1&pessoa=7',
      pendencia: f.pendencias[0],
    });
    expect(aviso.titulo).toMatch(/^Conta a atrasada: /);
    expect(aviso.texto).toContain('05/01');
  });

  it('até 3 atrasadas, contas e faturas juntas, um aviso para cada', () => {
    const f = financas([conta('a', '2026-03-01'), conta('b', '2026-03-02')], [fatura({ vencimento: '2026-03-05' })]);
    expect(ids(f)).toEqual(['atrasada-conta-a', 'atrasada-conta-b', 'atrasada-fatura-k1-2026-03']);
    expect(avisos(f).every((a) => a.pendencia)).toBe(true);
  });

  it('mais de 3 viram um aviso só, com quantidade e total, aberto no mês da mais antiga', () => {
    const lancamentos = ['2025-11-01', '2026-01-01', '2026-02-01', '2026-03-01'].map((v, i) =>
      conta(String(i), v, { valor: 1785 }),
    );
    const [aviso, ...outros] = avisos(financas(lancamentos));
    expect(outros).toEqual([]);
    expect(aviso.id).toBe('atrasadas');
    expect(aviso.titulo.replace(/\s/g, ' ')).toMatch(/^4 atrasadas: R\$ 7\.140/);
    expect(aviso.link).toBe('/gestao-financeira?ano=2025&mes=11&pessoa=7');
    expect(aviso.pendencia).toBeUndefined();
  });

  it('vencendo amanhã é urgente; em 3 dias é acompanhamento; em 4 dias ainda não avisa', () => {
    const lista = avisos(financas([conta('1', '2026-03-09'), conta('3', '2026-03-11'), conta('4', '2026-03-12')]));
    expect(lista.map((a) => [a.id, a.prioridade])).toEqual([
      ['vencendo-conta-1', PRIORIDADE.urgente],
      ['vencendo-conta-3', PRIORIDADE.acompanhamento],
    ]);
    expect(lista[0].titulo).toContain('vence amanhã');
    expect(lista[1].titulo).toContain('vence em 3 dias');
  });

  it('mais de 3 vencendo viram um aviso só, com o total', () => {
    const lancamentos = ['1', '2', '3', '4'].map((id) => conta(id, '2026-03-08'));
    const [aviso, ...outros] = avisos(financas(lancamentos));
    expect(outros).toEqual([]);
    expect(aviso).toMatchObject({ id: 'vencendo', prioridade: PRIORIDADE.urgente });
    expect(aviso.titulo).toMatch(/^4 contas vencem até 08\/03: /);
  });

  it('a fatura segue o vencimento do cartão, e não o dia 20', () => {
    const f = financas([], [fatura({ cartao: 'AZUL', vencimento: '2026-03-28' })]);
    expect(avisos(f, new Date(2026, 2, 20, 12))).toEqual([]);
    expect(avisos(f, new Date(2026, 2, 27, 12))[0]).toMatchObject({ prioridade: PRIORIDADE.urgente });

    const vencida = financas([], [fatura({ cartao: 'AZUL', vencimento: '2026-03-05' })]);
    expect(avisos(vencida, new Date(2026, 2, 6, 12))[0]).toMatchObject({ prioridade: PRIORIDADE.urgente });
    expect(avisos(vencida, new Date(2026, 2, 6, 12))[0].titulo).toMatch(/^Fatura AZUL atrasada: /);
  });

  it('cartão sem vencimento diz que contou o último dia do mês', () => {
    const f = financas([], [fatura({ cartao: 'AZUL', vencimento: null })]);
    const [perto] = avisos(f, new Date(2026, 2, 30, 12));
    expect(perto.titulo).toMatch(/^Fatura AZUL em aberto: /);
    expect(perto.texto).toContain('sem vencimento');
    const [passou] = avisos(f, new Date(2026, 3, 1, 12));
    expect(passou.titulo).toMatch(/^Fatura AZUL atrasada: /);
    expect(passou.texto).toContain('sem vencimento');
  });

  it('se as contas não carregaram avisa isso, em vez de parecer tudo em dia', () => {
    const [aviso, ...outros] = avisos(financas([conta('a', '2026-01-05')], [], { estado: 'erro' }));
    expect(outros).toEqual([]);
    expect(aviso).toMatchObject({
      id: 'financas-indisponivel',
      titulo: 'Não foi possível conferir as contas',
      prioridade: PRIORIDADE.urgente,
    });
  });

  it('quem não é uma pessoa das finanças não recebe aviso de contas', () => {
    expect(avisos(financas([], [], { temPessoa: false, pessoaId: null }))).toEqual([]);
  });

  it('avisa quando a fatura do mês seguinte tem a última parcela de compras', () => {
    const parcelas = [parcela({ numeroParcela: 10, numeroTotalParcela: 10 }), parcela()];
    const [aviso] = avisos(financas([], [], comParcelas(parcelas)));
    expect(aviso).toMatchObject({ id: 'cartao-terminam', tom: 'bom' });
    expect(aviso.texto).toContain('Geladeira');
  });

  it('a compra cancelada aparece pelo nome, sem a marcação técnica', () => {
    const cancelada = parcela({
      nomeCompra: 'SOFA [CANCELADA 3/10 DE 1000,00]',
      numeroParcela: 3,
      numeroTotalParcela: 3,
    });
    const [aviso] = avisos(financas([], [], comParcelas([cancelada])));
    expect(aviso.texto).toContain('SOFA');
    expect(aviso.texto).not.toContain('CANCELADA');
  });
});
