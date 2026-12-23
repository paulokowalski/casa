import { describe, expect, it } from 'vitest';
import type { ArResumoDia } from '../../types/arCondicionado';
import { formatCurrency } from '../../utils/format';
import { datasDoPeriodo, mesAte, type Periodo, ultimosDias } from './filtroDePeriodo';
import {
  comparacaoDaMedia,
  diasCompletos,
  inicioDaLeitura,
  mediaDosDiasCompletos,
  numeroDaPrevisao,
  numeroDoSol,
  numerosPorDia,
  previsaoDoMes,
} from './gastoDoMes';

const HOJE = '2026-12-22';
const DEZEMBRO = mesAte(HOJE);

const dia = (data: string, kwh: number | null, extra: Partial<ArResumoDia> = {}): ArResumoDia => ({
  data,
  aparelho: 'quarto',
  nome: 'Quarto',
  minutosLigado: 60,
  minutosNoMaximo: 0,
  minutosComDados: 1440,
  menorAjustado: null,
  maiorAmbiente: null,
  minutosSemPotencia: 0,
  kwh,
  ...extra,
});
const SALA = { aparelho: 'sala', nome: 'Sala' };
const dias = (de: string, ate: string, kwh: number, extra: Partial<ArResumoDia> = {}) =>
  datasDoPeriodo({ de, ate }).map((data) => dia(data, kwh, extra));

describe('diasCompletos', () => {
  const periodo: Periodo = { de: '2026-12-20', ate: HOJE };

  it('traz os dias antes de hoje com o consumo somado dos ares', () => {
    const lidos = [...dias('2026-12-20', HOJE, 5), ...dias('2026-12-20', HOJE, 2, SALA)];
    expect(diasCompletos(lidos, periodo, HOJE)).toEqual([
      { data: '2026-12-20', kwh: 7 },
      { data: '2026-12-21', kwh: 7 },
    ]);
  });

  it('aceita até 2 horas sem medição em cada ar', () => {
    const comFalta = (minutosSemPotencia: number) => [
      dia('2026-12-20', 5, { minutosComDados: 1380, minutosSemPotencia }),
      dia('2026-12-21', 5),
    ];
    expect(diasCompletos(comFalta(60), periodo, HOJE)).toHaveLength(2);
    expect(diasCompletos(comFalta(61), periodo, HOJE).map((d) => d.data)).toEqual(['2026-12-21']);
  });

  it('um ar com falta tira o dia, mesmo com o outro completo', () => {
    const lidos = [...dias('2026-12-20', '2026-12-21', 5), dia('2026-12-20', 2, SALA)];
    expect(diasCompletos(lidos, periodo, HOJE).map((d) => d.data)).toEqual(['2026-12-20']);
  });

  it('ar desligado o dia todo vale zero', () => {
    expect(diasCompletos([dia('2026-12-20', 5), dia('2026-12-21', null)], periodo, HOJE)).toEqual([
      { data: '2026-12-20', kwh: 5 },
      { data: '2026-12-21', kwh: 0 },
    ]);
  });

  it('dia antes da primeira energia medida não conta, mesmo com o ar lido e desligado', () => {
    expect(diasCompletos([dia('2026-12-20', null), dia('2026-12-21', 5)], periodo, HOJE)).toEqual([
      { data: '2026-12-21', kwh: 5 },
    ]);
  });

  it('ar que começou depois e ar que só mede horas não atrapalham os outros', () => {
    const lidos = [
      ...dias('2026-12-20', '2026-12-21', 5),
      dia('2026-12-21', 2, SALA),
      dia('2026-12-20', null, { aparelho: 'filho', minutosSemPotencia: 900 }),
    ];
    expect(diasCompletos(lidos, periodo, HOJE).map((d) => d.kwh)).toEqual([5, 7]);
  });

  it('sem leituras não há dia completo', () => {
    expect(diasCompletos([], periodo, HOJE)).toEqual([]);
  });
});

describe('mediaDosDiasCompletos', () => {
  it('deixa hoje e o dia incompleto de fora', () => {
    const lidos = [
      dia('2026-12-19', 1, { minutosComDados: 600 }),
      dia('2026-12-20', 10),
      dia('2026-12-21', 11.5),
      dia(HOJE, 2),
    ];
    expect(mediaDosDiasCompletos(lidos, DEZEMBRO, HOJE)).toBe(10.75);
  });

  it('sem nenhum dia completo não tem média', () => {
    expect(mediaDosDiasCompletos([dia(HOJE, 2)], DEZEMBRO, HOJE)).toBeNull();
  });
});

describe('previsaoDoMes', () => {
  it('soma o medido até ontem, hoje pela média e os dias que faltam', () => {
    const lidos = [...dias('2026-11-20', '2026-12-21', 10), dia(HOJE, 3)];
    expect(previsaoDoMes(lidos, HOJE)).toEqual({ kwh: 310, desde: null });
  });

  it('usa o medido de hoje quando já passou da média', () => {
    const lidos = [...dias('2026-11-20', '2026-12-21', 10), dia(HOJE, 14)];
    expect(previsaoDoMes(lidos, HOJE)?.kwh).toBe(314);
  });

  it('a média é só dos últimos 7 dias', () => {
    const lidos = [...dias('2026-11-20', '2026-12-14', 20), ...dias('2026-12-15', '2026-12-21', 10)];
    expect(previsaoDoMes(lidos, HOJE)?.kwh).toBe(14 * 20 + 7 * 10 + 10 * 10);
  });

  it('no começo do mês os 7 dias vêm do mês anterior, que não entra no total', () => {
    expect(previsaoDoMes(dias('2026-11-20', '2026-12-01', 10), '2026-12-02')?.kwh).toBe(310);
  });

  it('no último dia do mês não sobra dia para prever', () => {
    expect(previsaoDoMes(dias('2026-11-20', '2026-12-31', 10), '2026-12-31')?.kwh).toBe(310);
  });

  it('dia incompleto conta no medido e fica fora da média', () => {
    const lidos = [...dias('2026-11-20', '2026-12-20', 10), dia('2026-12-21', 4, { minutosComDados: 600 })];
    expect(previsaoDoMes(lidos, HOJE)?.kwh).toBe(20 * 10 + 4 + 10 * 10);
  });

  it('precisa de 3 dias completos entre os últimos 7', () => {
    expect(previsaoDoMes(dias('2026-12-20', '2026-12-21', 10), HOJE)).toBeNull();
    expect(previsaoDoMes(dias('2026-12-19', '2026-12-21', 10), HOJE)).not.toBeNull();
    expect(previsaoDoMes(dias('2026-12-01', '2026-12-14', 10), HOJE)).toBeNull();
  });

  it('medição que começou no meio do mês diz desde quando, sem inventar os dias de antes', () => {
    expect(previsaoDoMes(dias('2026-12-14', '2026-12-21', 10), HOJE)).toEqual({ kwh: 180, desde: '2026-12-14' });
    expect(previsaoDoMes(dias('2026-12-01', '2026-12-21', 10), HOJE)?.desde).toBeNull();
  });
});

describe('numeroDaPrevisao', () => {
  it('mostra o consumo inteiro, o custo e desde quando mede', () => {
    expect(numeroDaPrevisao({ kwh: 480.4, desde: null }, 0.9)).toEqual({
      rotulo: 'Previsão do mês',
      valor: '480 kWh',
      detalhe: formatCurrency(432),
    });
    expect(numeroDaPrevisao({ kwh: 180, desde: '2026-12-14' }, 0.9).detalhe).toBe(
      `${formatCurrency(162)} · medição desde 14/12`,
    );
  });

  it('sem dias bastantes diz quando aparece', () => {
    expect(numeroDaPrevisao(null, 0.9)).toEqual({
      rotulo: 'Previsão do mês',
      valor: '—',
      detalhe: 'a partir de 3 dias medidos',
    });
  });
});

describe('comparacaoDaMedia', () => {
  const comparados = (antes: number, agora: number) => [
    ...dias('2026-11-01', '2026-11-30', antes),
    ...dias('2026-12-01', '2026-12-21', agora),
  ];

  it('mês diz quanto mudou em relação ao mês anterior', () => {
    expect(comparacaoDaMedia(comparados(10, 8.8), DEZEMBRO, HOJE)).toBe('12% a menos que em novembro');
    expect(comparacaoDaMedia(comparados(10, 10.8), DEZEMBRO, HOJE)).toBe('8% a mais que em novembro');
  });

  it('diferença de até 5% é parecida', () => {
    expect(comparacaoDaMedia(comparados(10, 10.5), DEZEMBRO, HOJE)).toBe('Parecida com a de novembro');
    expect(comparacaoDaMedia(comparados(10, 9.5), DEZEMBRO, HOJE)).toBe('Parecida com a de novembro');
    expect(comparacaoDaMedia(comparados(10, 10.6), DEZEMBRO, HOJE)).toBe('6% a mais que em novembro');
  });

  it('outro período mostra as datas comparadas', () => {
    const periodo = { de: '2026-12-10', ate: '2026-12-14' };
    const lidos = (agora: number) => [
      ...dias('2026-12-05', '2026-12-09', 10),
      ...dias('2026-12-10', '2026-12-14', agora),
    ];
    expect(comparacaoDaMedia(lidos(15), periodo, HOJE)).toBe('50% a mais que de 05/12 a 09/12');
    expect(comparacaoDaMedia(lidos(10), periodo, HOJE)).toBe('Parecida com a de 05/12 a 09/12');
  });

  it('com hoje no período de 3 dias bastam os 2 dias já fechados', () => {
    const lidos = [...dias('2026-12-17', '2026-12-19', 10), ...dias('2026-12-20', '2026-12-21', 20), dia(HOJE, 1)];
    expect(comparacaoDaMedia(lidos, ultimosDias(3, HOJE), HOJE)).toBe('100% a mais que de 17/12 a 19/12');
  });

  it('sem 3 dias completos em um dos lados não compara', () => {
    const agora = dias('2026-12-01', '2026-12-21', 10);
    expect(comparacaoDaMedia([...dias('2026-11-29', '2026-11-30', 10), ...agora], DEZEMBRO, HOJE)).toBeNull();
    expect(comparacaoDaMedia([...dias('2026-11-28', '2026-11-30', 10), ...agora], DEZEMBRO, HOJE)).not.toBeNull();
    expect(comparacaoDaMedia(agora, DEZEMBRO, HOJE)).toBeNull();
    expect(comparacaoDaMedia(dias('2026-11-01', '2026-12-02', 10), DEZEMBRO, HOJE)).toBeNull();
  });

  it('ar novo não parece aumento: só entram os que têm os dois períodos', () => {
    const lidos = [...comparados(10, 10), ...dias('2026-12-01', '2026-12-21', 30, SALA)];
    expect(comparacaoDaMedia(lidos, DEZEMBRO, HOJE)).toBe('Parecida com a de novembro');
  });

  it('soma os ares comparáveis', () => {
    const lidos = [
      ...comparados(10, 20),
      ...dias('2026-11-01', '2026-11-30', 10, SALA),
      ...dias('2026-12-01', '2026-12-21', 10, SALA),
    ];
    expect(comparacaoDaMedia(lidos, DEZEMBRO, HOJE)).toBe('50% a mais que em novembro');
  });

  it('um dia só e período anterior zerado não comparam', () => {
    expect(comparacaoDaMedia(comparados(10, 10), { de: HOJE, ate: HOJE }, HOJE)).toBeNull();
    expect(comparacaoDaMedia(comparados(0, 10), DEZEMBRO, HOJE)).toBeNull();
  });
});

describe('numerosPorDia', () => {
  const lidos = [...dias('2026-11-01', '2026-11-30', 10), ...dias('2026-12-01', '2026-12-21', 20)];

  it('este mês traz a previsão antes da média comparada', () => {
    expect(numerosPorDia(lidos, DEZEMBRO, HOJE, 1, 1)).toEqual([
      { rotulo: 'Previsão do mês', valor: '620 kWh', detalhe: formatCurrency(620) },
      { rotulo: 'Média por dia', valor: '20 kWh', detalhe: `${formatCurrency(20)} · 100% a mais que em novembro` },
    ]);
  });

  it('mês passado e outros períodos não têm previsão', () => {
    const rotulos = (periodo: Periodo) => numerosPorDia(lidos, periodo, HOJE, 1, 1).map((n) => n.rotulo);
    expect(rotulos({ de: '2026-11-01', ate: '2026-11-30' })).toEqual(['Média por dia']);
    expect(rotulos(ultimosDias(10, HOJE))).toEqual(['Média por dia']);
  });

  it('sem dia completo usa a média do período, sem comparação', () => {
    expect(numerosPorDia([dia(HOJE, 3)], ultimosDias(3, HOJE), HOJE, 3, 1)).toEqual([
      { rotulo: 'Média por dia', valor: '3 kWh', detalhe: formatCurrency(3) },
    ]);
  });
});

describe('inicioDaLeitura', () => {
  it('começa no período anterior', () => {
    expect(inicioDaLeitura(DEZEMBRO, HOJE)).toBe('2026-11-01');
    expect(inicioDaLeitura(ultimosDias(3, HOJE), HOJE)).toBe('2026-12-17');
  });

  it('com um dia só começa no próprio dia', () => {
    expect(inicioDaLeitura({ de: HOJE, ate: HOJE }, HOJE)).toBe(HOJE);
  });

  it('quando os dois períodos juntos passam de 366 dias, lê só o escolhido', () => {
    expect(inicioDaLeitura(ultimosDias(183, HOJE), HOJE)).toBe(ultimosDias(366, HOJE).de);
    expect(inicioDaLeitura(ultimosDias(184, HOJE), HOJE)).toBe(ultimosDias(184, HOJE).de);
  });
});

describe('numeroDoSol', () => {
  const quarto = { aparelho: 'quarto', kwh: 100, kwhComSol: 50.004 };
  const sala = { aparelho: 'sala', kwh: 50, kwhComSol: 13 };
  const todos: [string, string][] = [
    ['quarto', 'Quarto'],
    ['sala', 'Sala'],
  ];

  it('soma os ares escolhidos e diz até quanto coube na geração', () => {
    expect(numeroDoSol([quarto, sala], todos, null)).toEqual({
      rotulo: 'Com sol',
      valor: 'até 42%',
      detalhe: '63 kWh enquanto as placas geravam',
    });
    expect(numeroDoSol([quarto, sala], [['sala', 'Sala']], null).valor).toBe('até 26%');
  });

  it('enquanto lê guarda o lugar', () => {
    expect(numeroDoSol(null, todos, null)).toEqual({ rotulo: 'Com sol', valor: '…' });
  });

  it('sem consumo nas horas com geração registrada não inventa porcentagem', () => {
    expect(numeroDoSol([], todos, null)).toEqual({ rotulo: 'Com sol', valor: '—' });
    expect(numeroDoSol([{ ...quarto, kwh: 0, kwhComSol: 0 }], todos, null).valor).toBe('—');
  });

  it('na falha diz o motivo e, se já tinha lido, mantém o número', () => {
    expect(numeroDoSol(null, todos, 'falhou')).toEqual({
      rotulo: 'Com sol',
      valor: '—',
      detalhe: 'sem o histórico da geração agora',
    });
    expect(numeroDoSol([sala], todos, 'falhou').valor).toBe('até 26%');
  });
});
