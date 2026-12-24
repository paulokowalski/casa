import { describe, expect, it } from 'vitest';
import {
  DIAS_PROGRAMACAO,
  andar,
  blocosDoDia,
  comConcluido,
  dataLonga,
  diaMes,
  diasDaVisao,
  diasDoPeriodo,
  diasEntre,
  ehExterno,
  grade,
  hora,
  horaNoDia,
  inicioDaSemana,
  itensPorDia,
  linhasDoDetalhe,
  ordenarDoDia,
  periodoDoItem,
  posicaoDoAgora,
  programacao,
  quando,
  resumoDoItem,
  situacao,
  somarDias,
  tituloDaVisao,
  visaoInicial,
  visiveisNoDia,
} from './calendario';
import { itemAgenda } from '../../test/fabricas';

describe('grade do mês', () => {
  it('tem 6 semanas e começa no domingo antes do dia 1 (mês de 0 a 11)', () => {
    const dias = grade(2026, 11);
    expect(dias).toHaveLength(42);
    expect(dias[0]).toBe('2026-11-29');
    expect(dias).toContain('2026-12-31');
    expect(dias[41]).toBe('2027-01-09');
  });

  it('mês que começa no domingo abre no próprio dia 1', () => {
    expect(grade(2026, 1)[0]).toBe('2026-02-01');
  });
});

describe('períodos', () => {
  it('lista os dias de um período que vira o ano, inclusive', () => {
    expect(diasDoPeriodo('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(diasDoPeriodo('2026-12-07', '2026-12-07')).toEqual(['2026-12-07']);
    expect(diasDoPeriodo('2026-12-07', '2026-12-01')).toEqual(['2026-12-07']);
  });

  it('conta os dias pelo calendário, sem errar no horário de verão', () => {
    expect(diasEntre('2026-02-27', '2026-03-01')).toBe(2);
    expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2);
    expect(diasEntre('2026-12-31', '2026-12-01')).toBe(-30);
  });
});

describe('textos', () => {
  it('fala os dias em palavras', () => {
    expect([0, 1, -1, 4, -2].map(quando)).toEqual(['hoje', 'amanhã', 'ontem', 'em 4 dias', 'há 2 dias']);
  });

  it('data longa com o dia da semana, sem mudar o dia pelo fuso', () => {
    expect(dataLonga('2026-12-07')).toBe('Segunda-feira, 7 de dezembro');
    expect(diaMes('2026-01-05')).toBe('05/01');
  });

  it('hora sem segundos e link de fora', () => {
    expect(hora('09:05:00')).toBe('09:05');
    expect(hora(null)).toBeNull();
    expect(ehExterno('https://exemplo.com')).toBe(true);
    expect(ehExterno('/agenda')).toBe(false);
    expect(ehExterno('javascript:alert(1)')).toBe(false);
  });
});

describe('visões', () => {
  it('mês mostra a grade de 6 semanas do mês do dia de referência', () => {
    const dias = diasDaVisao('mes', '2026-12-12');
    expect(dias).toHaveLength(42);
    expect(dias[0]).toBe('2026-11-29');
  });

  it('semana vai de domingo a sábado, mesmo virando o mês e o ano', () => {
    expect(diasDaVisao('semana', '2026-12-12')).toEqual(diasDoPeriodo('2026-12-06', '2026-12-12'));
    expect(diasDaVisao('semana', '2026-12-31')).toEqual(diasDoPeriodo('2026-12-27', '2027-01-02'));
    expect(diasDaVisao('semana', '2026-12-06')[0]).toBe('2026-12-06');
  });

  it('programação começa no dia de referência e mostra 30 dias', () => {
    const dias = diasDaVisao('programacao', '2026-12-12');
    expect(dias).toHaveLength(DIAS_PROGRAMACAO);
    expect(dias[0]).toBe('2026-12-12');
    expect(dias.at(-1)).toBe('2027-01-10');
  });

  it('andar troca de mês (indo para o dia 1), de semana ou de página da programação', () => {
    expect(andar('mes', '2026-12-31', 1)).toBe('2027-01-01');
    expect(andar('mes', '2026-03-31', -1)).toBe('2026-02-01');
    expect(andar('semana', '2026-12-30', 1)).toBe('2027-01-06');
    expect(andar('semana', '2026-12-12', -1)).toBe('2026-12-05');
    expect(andar('programacao', '2026-12-12', 1)).toBe('2027-01-11');
    expect(andar('programacao', '2026-12-12', -1)).toBe('2026-11-12');
  });

  it('título do mês e da semana, com mês e ano dos dois lados só quando viram', () => {
    expect(tituloDaVisao('mes', '2026-03-05')).toBe('Março de 2026');
    expect(tituloDaVisao('programacao', '2026-12-12')).toBe('Dezembro de 2026');
    expect(tituloDaVisao('semana', '2026-12-12')).toBe('6 – 12 de dez. de 2026');
    expect(tituloDaVisao('semana', '2026-12-01')).toBe('29 de nov. – 5 de dez. de 2026');
    expect(tituloDaVisao('semana', '2026-12-31')).toBe('27 de dez. de 2026 – 2 de jan. de 2027');
  });

  it('visão do endereço vale se for conhecida; sem ela, programação no celular e mês no computador', () => {
    expect(visaoInicial('semana', true)).toBe('semana');
    expect(visaoInicial('mes', true)).toBe('mes');
    expect(visaoInicial(null, true)).toBe('programacao');
    expect(visaoInicial(null, false)).toBe('mes');
    expect(visaoInicial('outra', false)).toBe('mes');
  });

  it('somar dias atravessa fevereiro de ano bissexto e a semana vira o ano', () => {
    expect(somarDias('2028-02-28', 1)).toBe('2028-02-29');
    expect(somarDias('2026-02-28', 1)).toBe('2026-03-01');
    expect(inicioDaSemana('2027-01-01')).toBe('2026-12-27');
  });
});

describe('itens por dia', () => {
  const dias = diasDoPeriodo('2026-12-06', '2026-12-12');

  it('quem dura vários dias aparece em cada dia, cortado no período mostrado', () => {
    const ferias = itemAgenda({ chave: 'F', data: '2026-12-01', dataFim: '2026-12-08' });
    expect([...itensPorDia([ferias], dias).keys()]).toEqual(['2026-12-06', '2026-12-07', '2026-12-08']);
  });

  it('ignora itens fora do período e listas vazias', () => {
    expect(itensPorDia([itemAgenda({ data: '2026-12-20' })], dias).size).toBe(0);
    expect(itensPorDia([itemAgenda({ data: '2026-11-01', dataFim: '2026-11-03' })], dias).size).toBe(0);
    expect(itensPorDia([], dias).size).toBe(0);
    expect(itensPorDia([itemAgenda()], []).size).toBe(0);
  });

  it('cada dia vem com o dia todo primeiro e depois pela hora', () => {
    const m = itensPorDia(
      [
        itemAgenda({ chave: 'tarde', hora: '14:00:00' }),
        itemAgenda({ chave: 'diaTodo', hora: null }),
        itemAgenda({ chave: 'manha', hora: '09:30:00' }),
      ],
      dias,
    );
    expect(m.get('2026-12-12')?.map((i) => i.chave)).toEqual(['diaTodo', 'manha', 'tarde']);
  });

  it('ordenar não muda a lista original', () => {
    const lista = [itemAgenda({ chave: 'b', hora: '10:00' }), itemAgenda({ chave: 'a', hora: '08:00' })];
    expect(ordenarDoDia(lista).map((i) => i.chave)).toEqual(['a', 'b']);
    expect(lista[0].chave).toBe('b');
  });

  it('cabe tudo, ou a última linha vira "+N mais"', () => {
    const tres = ['a', 'b', 'c'].map((chave) => itemAgenda({ chave }));
    expect(visiveisNoDia(tres, 3)).toEqual({ mostra: tres, mais: 0 });
    const r = visiveisNoDia([...tres, itemAgenda({ chave: 'd' }), itemAgenda({ chave: 'e' })], 3);
    expect(r.mostra.map((i) => i.chave)).toEqual(['a', 'b']);
    expect(r.mais).toBe(3);
    expect(visiveisNoDia([], 3)).toEqual({ mostra: [], mais: 0 });
  });

  it('quem dura vários dias fica junto dos de dia todo, mesmo com hora de início', () => {
    const lista = [
      itemAgenda({ chave: 'cedo', hora: '08:00:00' }),
      itemAgenda({ chave: 'viagem', hora: '22:00:00', dataFim: '2026-12-14' }),
    ];
    expect(ordenarDoDia(lista).map((i) => i.chave)).toEqual(['viagem', 'cedo']);
    expect(blocosDoDia(lista).map((b) => b.item.chave)).toEqual(['cedo']);
    expect(posicaoDoAgora(ordenarDoDia(lista), 9 * 60)).toBe(2);
    expect(horaNoDia(lista[0])).toBe('08:00');
    expect(horaNoDia(lista[1])).toBeNull();
  });
});

describe('grade da semana', () => {
  it('cada item com hora vira um bloco no minuto do dia; sem hora fica de fora', () => {
    const b = blocosDoDia([itemAgenda({ hora: '09:30:00' }), itemAgenda({ chave: 'x', hora: null })]);
    expect(b).toHaveLength(1);
    expect(b[0]).toMatchObject({ inicio: 570, coluna: 0, colunas: 1 });
  });

  it('itens que se encontram no horário dividem a largura; o seguinte, livre, volta a ocupar tudo', () => {
    const b = blocosDoDia([
      itemAgenda({ chave: 'a', hora: '09:00' }),
      itemAgenda({ chave: 'b', hora: '09:30' }),
      itemAgenda({ chave: 'c', hora: '10:00' }),
      itemAgenda({ chave: 'd', hora: '14:00' }),
    ]);
    const por = Object.fromEntries(b.map((x) => [x.item.chave, [x.coluna, x.colunas]]));
    // a (9h às 10h) e b (9h30 às 10h30) se encontram; c (10h) reaproveita a coluna de a, mas ainda encontra b
    expect(por).toEqual({ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] });
  });

  it('item que começa quando o outro termina não divide a largura', () => {
    const b = blocosDoDia([itemAgenda({ chave: 'a', hora: '09:00' }), itemAgenda({ chave: 'b', hora: '10:00' })]);
    expect(b.map((x) => x.colunas)).toEqual([1, 1]);
    expect(blocosDoDia([])).toEqual([]);
  });
});

describe('programação', () => {
  const dias = diasDoPeriodo('2026-12-10', '2026-12-14');

  it('mostra só os dias com algo marcado, e sempre hoje', () => {
    const m = new Map([['2026-12-13', [itemAgenda()]]]);
    const grupos = programacao(m, dias, '2026-12-11');
    expect(grupos.map((g) => g.data)).toEqual(['2026-12-11', '2026-12-13']);
    expect(grupos[0].itens).toEqual([]);
  });

  it('hoje fora do período não entra; período sem nada fica vazio', () => {
    expect(programacao(new Map(), dias, '2026-12-20')).toEqual([]);
  });

  it('a linha de agora entra antes do primeiro item com hora depois de agora', () => {
    const lista = [
      itemAgenda({ chave: 'diaTodo' }),
      itemAgenda({ chave: 'manha', hora: '09:00' }),
      itemAgenda({ chave: 'tarde', hora: '14:00' }),
    ];
    expect(posicaoDoAgora(lista, 8 * 60)).toBe(1);
    expect(posicaoDoAgora(lista, 9 * 60)).toBe(2);
    expect(posicaoDoAgora(lista, 20 * 60)).toBe(3);
    expect(posicaoDoAgora([], 600)).toBe(0);
  });
});

describe('textos do item', () => {
  const hoje = '2026-12-12';

  it('situação: feito, paga, em andamento, terminou e quando', () => {
    expect(situacao(itemAgenda({ concluido: true }), hoje)).toBe('feito');
    expect(situacao(itemAgenda({ tipo: 'CONTA', concluido: true }), hoje)).toBe('paga');
    expect(situacao(itemAgenda({ tipo: 'FATURA', concluido: true }), hoje)).toBe('paga');
    expect(situacao(itemAgenda({ data: '2026-12-10', dataFim: '2026-12-15' }), hoje)).toBe('em andamento');
    expect(situacao(itemAgenda({ data: '2026-12-01', dataFim: '2026-12-11' }), hoje)).toBe('terminou ontem');
    expect(situacao(itemAgenda({ data: '2026-12-15' }), hoje)).toBe('em 3 dias');
    expect(situacao(itemAgenda({ data: hoje }), hoje)).toBe('hoje');
  });

  it('resumo do cartão: período, hora ou dia todo, com valor e local', () => {
    expect(resumoDoItem(itemAgenda({ hora: '09:30:00', local: 'Escola' }))).toBe('09:30 · Escola');
    expect(resumoDoItem(itemAgenda({ tipo: 'CONTA', valor: 640 }))).toMatch(/^Dia todo · R\$\s640,00$/);
    expect(resumoDoItem(itemAgenda({ data: '2026-07-01', dataFim: '2026-07-12' }))).toBe('01/07 a 12/07 (12 dias)');
  });

  it('período só para quem dura vários dias, virando o ano', () => {
    expect(periodoDoItem(itemAgenda())).toBeNull();
    expect(periodoDoItem(itemAgenda({ data: '2026-12-30', dataFim: '2027-01-02' }))).toBe('30/12 a 02/01 (4 dias)');
  });

  it('detalhes com quando, tipo, observação, alerta e repetição', () => {
    const linhas = linhasDoDetalhe(
      itemAgenda({
        hora: '09:30:00',
        local: 'Escola',
        detalhe: 'Levar o caderno',
        alerta: 'NA_VESPERA',
        repeticao: 'SEMANAL',
        repetirAte: '2027-03-31',
      }),
    );
    expect(linhas).toEqual([
      'Sábado, 12 de dezembro · 09:30',
      'Compromisso · Escola',
      'Levar o caderno',
      'Alerta: na véspera, às 19h',
      'Repete toda semana até 31/03/2027',
    ]);
  });

  it('detalhes de vários dias dizem o período e a hora em que começa', () => {
    const viagem = itemAgenda({ data: '2026-12-08', dataFim: '2026-12-12', hora: '22:00:00' });
    expect(linhasDoDetalhe(viagem)[0]).toBe('08/12 a 12/12 (5 dias) · começa às 22:00');
    expect(linhasDoDetalhe({ ...viagem, hora: null })[0]).toBe('08/12 a 12/12 (5 dias)');
  });

  it('detalhes sem hora, sem alerta e sem repetição ficam curtos', () => {
    expect(linhasDoDetalhe(itemAgenda({ tipo: 'FERIADO', alerta: null, repeticao: null }))).toEqual([
      'Sábado, 12 de dezembro · dia todo',
      'Feriado',
    ]);
    expect(linhasDoDetalhe(itemAgenda({ alerta: 'NENHUM', repeticao: 'MENSAL' }))).toEqual([
      'Sábado, 12 de dezembro · dia todo',
      'Compromisso',
      'Repete todo mês',
    ]);
  });
});

describe('marcar como feito na hora', () => {
  it('muda só o item da chave, sem mexer na lista original', () => {
    const lista = [itemAgenda({ chave: 'a' }), itemAgenda({ chave: 'b' })];
    const nova = comConcluido(lista, 'b', true);
    expect(nova.map((i) => i.concluido)).toEqual([false, true]);
    expect(lista[1].concluido).toBe(false);
    expect(nova[0]).toBe(lista[0]);
  });

  it('desmarca, e chave que não existe não muda nada', () => {
    const lista = [itemAgenda({ chave: 'a', concluido: true })];
    expect(comConcluido(lista, 'a', false)[0].concluido).toBe(false);
    expect(comConcluido(lista, 'x', false)).toEqual(lista);
  });
});
