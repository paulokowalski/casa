import { describe, expect, it, vi } from 'vitest';
import { pendenciasDe, type Pendencia } from '../../lib/financas/pendencias';
import { fatura, lancamento } from '../../test/fabricas';
import { formatCurrencyCurto } from '../../utils/format';
import {
  agruparPorMes,
  marcarTodas,
  parcelasAtrasadasDe,
  perguntaDeMarcarTodas,
  resultadoDaMarcacao,
  resumoDosAtrasados,
} from './atrasados';

const contaDe = (id: string, vencimento: string, valor = 100): Pendencia =>
  pendenciasDe(
    [lancamento({ id, contaId: `c-${id}`, vencimento, competencia: vencimento.slice(0, 7), valor, paga: false })],
    [],
  )[0];

describe('agruparPorMes', () => {
  it('junta por mês, do mais antigo ao mais novo, com o nome do mês', () => {
    const grupos = agruparPorMes([
      contaDe('a', '2026-12-05'),
      contaDe('b', '2026-11-20'),
      contaDe('c', '2026-11-10'),
      contaDe('d', '2025-12-10'),
    ]);

    expect(grupos.map((g) => g.titulo)).toEqual(['Dezembro de 2025', 'Novembro de 2026', 'Dezembro de 2026']);
    expect(grupos[1].itens.map((p) => p.chave)).toEqual(['conta-b', 'conta-c']);
  });

  it('sem atrasos não há grupos', () => {
    expect(agruparPorMes([])).toEqual([]);
  });
});

describe('marcarTodas', () => {
  const tres = [contaDe('a', '2026-10-05'), contaDe('b', '2026-11-05'), contaDe('c', '2026-12-05')];

  it('manda um pedido por vez, com o vencimento como data do pagamento', async () => {
    let emAndamento = 0;
    let maximo = 0;
    const marcar = vi.fn(async () => {
      emAndamento++;
      maximo = Math.max(maximo, emAndamento);
      await Promise.resolve();
      emAndamento--;
    });

    expect(await marcarTodas(tres, marcar)).toEqual({ marcadas: 3, falharam: 0 });
    expect(maximo).toBe(1);
    expect(marcar.mock.calls).toEqual(tres.map((p) => [p, true, p.vencimento]));
  });

  it('se uma falha, tenta as outras e conta quantas faltaram', async () => {
    const marcar = vi.fn((p: Pendencia) =>
      p.chave === 'conta-a' ? Promise.reject(new Error('fora')) : Promise.resolve(),
    );

    expect(await marcarTodas(tres, marcar)).toEqual({ marcadas: 2, falharam: 1 });
    expect(marcar).toHaveBeenCalledTimes(3);
  });

  it('lista vazia não manda nada', async () => {
    const marcar = vi.fn();
    expect(await marcarTodas([], marcar)).toEqual({ marcadas: 0, falharam: 0 });
    expect(marcar).not.toHaveBeenCalled();
  });
});

describe('textos da faixa', () => {
  it('resume quantidade e total', () => {
    expect(resumoDosAtrasados([contaDe('a', '2026-11-05', 7000), contaDe('b', '2026-11-06', 140)])).toBe(
      `2 atrasadas: ${formatCurrencyCurto(7140)}`,
    );
    expect(resumoDosAtrasados([contaDe('a', '2026-11-05', 50)])).toBe(`1 atrasada: ${formatCurrencyCurto(50)}`);
  });

  it('pergunta antes de marcar todas, dizendo a data que será usada', () => {
    expect(perguntaDeMarcarTodas([contaDe('a', '2026-11-05', 7000), contaDe('b', '2026-11-06', 140)])).toBe(
      `Marcar 2 contas e faturas (${formatCurrencyCurto(7140)}) como pagas? A data do pagamento será o vencimento de cada uma.`,
    );
  });

  it('diz quantas foram marcadas e quantas faltaram', () => {
    expect(resultadoDaMarcacao({ marcadas: 2, falharam: 0 })).toBe('2 marcadas como pagas.');
    expect(resultadoDaMarcacao({ marcadas: 1, falharam: 0 })).toBe('1 marcada como paga.');
    expect(resultadoDaMarcacao({ marcadas: 2, falharam: 1 })).toBe('2 marcadas. 1 não foi salva: tente de novo.');
    expect(resultadoDaMarcacao({ marcadas: 1, falharam: 2 })).toBe('1 marcada. 2 não foram salvas: tente de novo.');
    expect(resultadoDaMarcacao({ marcadas: 0, falharam: 3 })).toBe('3 não foram salvas: tente de novo.');
  });
});

describe('parcelasAtrasadasDe', () => {
  it('conta só as parcelas daquela conta e ignora faturas', () => {
    const atrasadas = [
      contaDe('a', '2026-10-05'),
      { ...contaDe('b', '2026-11-05'), alvo: { lancamentoId: 'b', contaId: 'c-a' } },
      contaDe('d', '2026-11-05'),
      ...pendenciasDe([], [fatura({ paga: false, total: 10 })]),
    ];
    expect(parcelasAtrasadasDe('c-a', atrasadas)).toBe(2);
    expect(parcelasAtrasadasDe('outra', atrasadas)).toBe(0);
  });
});
