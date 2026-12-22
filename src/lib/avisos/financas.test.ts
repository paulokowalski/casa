import { describe, expect, it } from 'vitest';
import type { LinhaConta, VisaoMensal } from '../financas/visaoMensal';
import type { DadosDoMes } from '../financas/dadosDoMes';
import type { FinancasHome } from '../../hooks/useFinancasHome';
import { lancamento, parcela } from '../../test/fabricas';
import { avisosFinancas } from './financas';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const AGORA = new Date(2026, 2, 8, 12);

function linha(chave: string, vencimento: string, campos: Partial<LinhaConta> = {}): LinhaConta {
  return {
    chave,
    lancamento: lancamento({ id: chave, vencimento }),
    descricao: `Conta ${chave}`,
    detalhe: '',
    categoria: 'Casa',
    tipo: 'RECORRENTE',
    vencimento,
    valor: 100,
    situacao: 'pendente',
    paga: false,
    diasParaVencer: null,
    ...campos,
  };
}

const fatura = (paga = false): LinhaConta =>
  linha('cartao', '', { lancamento: null, tipo: 'CARTAO', vencimento: null, valor: 900, paga });

const visao = (linhas: LinhaConta[]) => ({ linhas }) as unknown as VisaoMensal;

function financas(
  atual: VisaoMensal | null,
  proximo: VisaoMensal | null = null,
  dadosProximo: Partial<DadosDoMes> | null = null,
): FinancasHome {
  return {
    temPessoa: true,
    estado: 'ok',
    atual: { ano: 2026, mes: 3, dados: null, visao: atual },
    proximo: { ano: 2026, mes: 4, dados: dadosProximo as DadosDoMes | null, visao: proximo },
  };
}

const ids = (f: FinancasHome, agora = AGORA) => avisosFinancas(f, agora).map((a) => a.id);

describe('avisosFinancas', () => {
  it('sem visão de nenhum mês não avisa nada', () => {
    expect(avisosFinancas(financas(null), AGORA)).toEqual([]);
  });

  it('conta atrasada vira aviso urgente', () => {
    const [aviso] = avisosFinancas(financas(visao([linha('a', '2026-03-05')])), AGORA);
    expect(aviso).toMatchObject({ id: 'conta-atrasada-a', tom: 'ruim', prioridade: PRIORIDADE.urgente });
    expect(aviso.texto).toContain('05/03');
  });

  it('mais de 3 atrasadas viram um aviso só, com o total', () => {
    const linhas = ['a', 'b', 'c', 'd'].map((c) => linha(c, '2026-03-01'));
    const avisos = avisosFinancas(financas(visao(linhas)), AGORA);
    expect(avisos.map((a) => a.id)).toEqual(['contas-atrasadas']);
    expect(avisos[0].titulo).toMatch(/^4 contas atrasadas/);
  });

  it('vencendo amanhã é urgente; em 3 dias é acompanhamento; em 4 dias ainda não avisa', () => {
    const avisos = avisosFinancas(
      financas(visao([linha('amanha', '2026-03-09'), linha('tres', '2026-03-11'), linha('quatro', '2026-03-12')])),
      AGORA,
    );
    expect(avisos.map((a) => [a.id, a.prioridade])).toEqual([
      ['conta-vencendo-amanha', PRIORIDADE.urgente],
      ['conta-vencendo-tres', PRIORIDADE.acompanhamento],
    ]);
    expect(avisos[0].titulo).toContain('vence amanhã');
    expect(avisos[1].titulo).toContain('vence em 3 dias');
  });

  it('ignora contas pagas e não repete a mesma conta do mês atual e do seguinte', () => {
    const mesma = linha('x', '2026-03-09');
    const f = financas(visao([mesma, linha('paga', '2026-03-09', { paga: true })]), visao([mesma]));
    expect(ids(f)).toEqual(['conta-vencendo-x']);
  });

  it('fatura em aberto só fica urgente a partir do dia 20', () => {
    const f = financas(visao([fatura()]));
    expect(avisosFinancas(f, AGORA)[0]).toMatchObject({ id: 'fatura-aberta', prioridade: PRIORIDADE.acompanhamento });
    expect(avisosFinancas(f, new Date(2026, 2, 20, 12))[0]).toMatchObject({ prioridade: PRIORIDADE.urgente });
    expect(ids(financas(visao([fatura(true)])))).toEqual([]);
  });

  it('avisa quando a fatura do mês seguinte tem a última parcela de compras', () => {
    const dados = { parcelasCartao: [parcela({ numeroParcela: 10, numeroTotalParcela: 10 }), parcela()] };
    const [aviso] = avisosFinancas(financas(visao([]), visao([]), dados), AGORA);
    expect(aviso).toMatchObject({ id: 'cartao-terminam', tom: 'bom' });
    expect(aviso.texto).toContain('Geladeira');
  });

  it('a compra cancelada aparece pelo nome, sem a marcação técnica', () => {
    const cancelada = parcela({
      nomeCompra: 'SOFA [CANCELADA 3/10 DE 1000,00]',
      numeroParcela: 3,
      numeroTotalParcela: 3,
    });
    const [aviso] = avisosFinancas(financas(visao([]), visao([]), { parcelasCartao: [cancelada] }), AGORA);
    expect(aviso.texto).toContain('SOFA');
    expect(aviso.texto).not.toContain('CANCELADA');
  });
});
