import { describe, expect, it, vi } from 'vitest';
import {
  comTotal,
  consumoRecente,
  desdeODia,
  historicoDosAnos,
  linhasDoPeriodo,
  medidaDoAparelho,
  numerosDoConsumo,
  porAno,
  porMes,
  resumoDasLinhas,
  textoDoValor,
} from './periodos';
import { formatCurrency } from '../../utils/format';
import type { ArResumoDia } from '../../types/arCondicionado';

const resumo = (data: string, aparelho: string, minutosLigado: number, kwh: number | null = null): ArResumoDia => ({
  data,
  aparelho,
  nome: aparelho,
  minutosLigado,
  minutosNoMaximo: 0,
  minutosComDados: 1440,
  menorAjustado: null,
  maiorAmbiente: null,
  kwh,
});

describe('porMes', () => {
  it('soma as horas de cada ar nos últimos 12 meses, atravessando a virada do ano', () => {
    const dias = [
      resumo('2025-12-31', 'sala', 60),
      resumo('2026-01-01', 'sala', 90),
      resumo('2026-01-02', 'sala', 30),
      resumo('2026-01-02', 'quarto', 45),
    ];
    const linhas = porMes(dias, '2026-02', 'horas');
    expect(linhas).toHaveLength(12);
    expect(linhas[0]).toEqual({ mes: 'mar/25' });
    expect(linhas[10]).toEqual({ mes: 'jan/26', sala: 2, quarto: 0.8 });
    expect(linhas[11]).toEqual({ mes: 'fev/26' });
    expect(linhas[9]).toEqual({ mes: 'dez/25', sala: 1 });
  });

  it('ignora o que ficou fora dos 12 meses', () => {
    expect(porMes([resumo('2025-02-28', 'sala', 60)], '2026-02', 'horas').every((l) => !('sala' in l))).toBe(true);
  });

  it('soma o consumo em kWh e pula os dias sem medição', () => {
    const dias = [
      resumo('2026-02-01', 'sala', 60, 1.234),
      resumo('2026-02-02', 'sala', 60, 2.1),
      resumo('2026-02-03', 'sala', 60),
    ];
    expect(porMes(dias, '2026-02', 'kwh')[11]).toEqual({ mes: 'fev/26', sala: 3.33 });
  });

  it('sem histórico devolve os 12 meses vazios', () => {
    expect(porMes([], '2026-12', 'kwh').map((l) => l.mes)).toEqual([
      'jan/26',
      'fev/26',
      'mar/26',
      'abr/26',
      'mai/26',
      'jun/26',
      'jul/26',
      'ago/26',
      'set/26',
      'out/26',
      'nov/26',
      'dez/26',
    ]);
  });
});

describe('porAno', () => {
  it('soma horas por ano em ordem crescente', () => {
    const dias = [
      resumo('2026-03-01', 'sala', 120),
      resumo('2025-07-01', 'sala', 60),
      resumo('2026-04-01', 'quarto', 30),
    ];
    expect(porAno(dias, 'horas')).toEqual([
      { ano: '2025', sala: 1 },
      { ano: '2026', sala: 2, quarto: 0.5 },
    ]);
  });

  it('sem nenhum kWh medido não devolve linha', () => {
    expect(porAno([resumo('2026-03-01', 'sala', 120)], 'kwh')).toEqual([]);
  });
});

describe('historicoDosAnos', () => {
  it('lê do ano atual para trás e para no primeiro ano sem leitura', async () => {
    const ler = vi.fn((de: string) =>
      Promise.resolve(
        de === '2026-01-01'
          ? [resumo('2026-05-01', 'sala', 1)]
          : de === '2025-01-01'
            ? [resumo('2025-05-01', 'sala', 2)]
            : [],
      ),
    );
    const dias = await historicoDosAnos(ler, 2026);
    expect(dias.map((d) => d.data)).toEqual(['2026-05-01', '2025-05-01']);
    expect(ler.mock.calls).toEqual([
      ['2026-01-01', '2026-12-31'],
      ['2025-01-01', '2025-12-31'],
      ['2024-01-01', '2024-12-31'],
    ]);
  });

  it('logo depois da virada, o ano atual vazio não impede de ler o ano anterior', async () => {
    const ler = vi.fn((de: string) => Promise.resolve(de === '2025-01-01' ? [resumo('2025-12-31', 'sala', 2)] : []));
    const dias = await historicoDosAnos(ler, 2026);
    expect(dias.map((d) => d.data)).toEqual(['2025-12-31']);
    expect(ler.mock.calls).toEqual([
      ['2026-01-01', '2026-12-31'],
      ['2025-01-01', '2025-12-31'],
      ['2024-01-01', '2024-12-31'],
    ]);
  });

  it('para em 10 anos mesmo se todos tiverem leitura', async () => {
    const ler = vi.fn(() => Promise.resolve([resumo('2026-05-01', 'sala', 1)]));
    await historicoDosAnos(ler, 2026);
    expect(ler).toHaveBeenCalledTimes(10);
  });

  it('repassa o erro da API', async () => {
    await expect(historicoDosAnos(() => Promise.reject(new Error('fora do ar')), 2026)).rejects.toThrow('fora do ar');
  });
});

describe('linhasDoPeriodo', () => {
  const dias = [
    resumo('2026-12-15', 'sala', 60, 1),
    resumo('2026-12-15', 'quarto', 120, 2),
    resumo('2025-06-01', 'sala', 30, 0.5),
  ];

  it('no dia usa uma linha por data', () => {
    expect(linhasDoPeriodo(dias, 'dia', 'kwh', 'todos', '2026-12')).toEqual([
      { data: '2025-06-01', dia: '01/06', sala: 0.5 },
      { data: '2026-12-15', dia: '15/12', sala: 1, quarto: 2 },
    ]);
  });

  it('no mês usa os 12 meses e no ano um por ano', () => {
    expect(linhasDoPeriodo(dias, 'mes', 'horas', 'todos', '2026-12')[11]).toEqual({
      mes: 'dez/26',
      sala: 1,
      quarto: 2,
    });
    expect(linhasDoPeriodo(dias, 'ano', 'kwh', 'todos', '2026-12')).toEqual([
      { ano: '2025', sala: 0.5 },
      { ano: '2026', sala: 1, quarto: 2 },
    ]);
  });

  it('com um aparelho escolhido deixa só ele', () => {
    expect(linhasDoPeriodo(dias, 'ano', 'kwh', 'quarto', '2026-12')).toEqual([{ ano: '2026', quarto: 2 }]);
  });
});

describe('resumoDasLinhas', () => {
  const nomes: [string, string][] = [
    ['sala', 'Sala'],
    ['quarto', 'Quarto'],
  ];

  it('soma o total, faz a média só das linhas com valor e ordena quem mais pesa', () => {
    const r = resumoDasLinhas([{ mes: 'jan', sala: 1, quarto: 3.5 }, { mes: 'fev' }, { mes: 'mar', sala: 1.5 }], nomes);
    expect(r).toEqual({
      total: 6,
      media: 3,
      partes: [
        { aparelho: 'quarto', nome: 'Quarto', valor: 3.5, percentual: 58 },
        { aparelho: 'sala', nome: 'Sala', valor: 2.5, percentual: 42 },
      ],
    });
  });

  it('ignora o que não é de um aparelho e quem não tem valor', () => {
    expect(resumoDasLinhas([{ data: '2026-01-01', dia: '01/01', sala: 2 }], nomes).partes).toEqual([
      { aparelho: 'sala', nome: 'Sala', valor: 2, percentual: 100 },
    ]);
  });

  it('sem valor nenhum não tem total nem média', () => {
    expect(resumoDasLinhas([{ mes: 'jan' }], nomes)).toEqual({ total: null, media: null, partes: [] });
  });

  it('total zero não divide por zero', () => {
    expect(resumoDasLinhas([{ ano: '2026', sala: 0 }], nomes).partes[0].percentual).toBe(0);
  });
});

describe('medidaDoAparelho', () => {
  const dias = [resumo('2026-01-01', 'sala', 60, 1), resumo('2026-01-01', 'quarto', 60)];

  it('mostra o consumo quando o ar escolhido tem kWh medido', () => {
    expect(medidaDoAparelho(dias, 'sala')).toBe('kwh');
  });

  it('cai para o uso quando o ar escolhido não mede kWh, mesmo que outro meça', () => {
    expect(medidaDoAparelho(dias, 'quarto')).toBe('horas');
  });

  it('em todos, basta um ar com kWh para mostrar o consumo', () => {
    expect(medidaDoAparelho(dias, 'todos')).toBe('kwh');
    expect(medidaDoAparelho([resumo('2026-01-01', 'quarto', 60)], 'todos')).toBe('horas');
  });
});

describe('textoDoValor', () => {
  it('consumo vem em kWh com o custo pela tarifa', () => {
    expect(textoDoValor(2.5, 'kwh', 0.9)).toBe(`2,5 kWh · ${formatCurrency(2.25)}`);
  });

  it('uso vem em horas', () => {
    expect(textoDoValor(12.5, 'horas', 0.9)).toBe('12,5 h');
  });
});

describe('numerosDoConsumo', () => {
  const resumoDe = (total: number, media: number) => ({
    total,
    media,
    partes: [{ aparelho: 'quarto', nome: 'Quarto', valor: total, percentual: 100 }],
  });

  it('consumo mostra total, custo e média do período', () => {
    expect(numerosDoConsumo(resumoDe(30, 3), 'kwh', 'mes', 0.9)).toEqual([
      { rotulo: 'Consumo · últimos 12 meses', valor: '30 kWh' },
      { rotulo: 'Custo', valor: formatCurrency(27) },
      { rotulo: 'Média por mês', valor: '3 kWh' },
    ]);
  });

  it('uso com mais de um ar mostra o mais usado no lugar do custo', () => {
    const doisAres = {
      ...resumoDe(40, 1.5),
      partes: [
        { aparelho: 'quarto', nome: 'Quarto', valor: 30, percentual: 75 },
        { aparelho: 'sala', nome: 'Sala', valor: 10, percentual: 25 },
      ],
    };
    expect(numerosDoConsumo(doisAres, 'horas', 'dia', 0.9)).toEqual([
      { rotulo: 'Uso · últimos 30 dias', valor: '40 h' },
      { rotulo: 'Mais usado', valor: 'Quarto' },
      { rotulo: 'Média por dia', valor: '1,5 h' },
    ]);
  });

  it('uso de um ar só não repete o nome dele como o mais usado', () => {
    expect(numerosDoConsumo(resumoDe(40, 1.5), 'horas', 'dia', 0.9)).toEqual([
      { rotulo: 'Uso · últimos 30 dias', valor: '40 h' },
      { rotulo: 'Média por dia', valor: '1,5 h' },
    ]);
  });

  it('no ano fala em todos os anos', () => {
    expect(numerosDoConsumo(resumoDe(1, 1), 'kwh', 'ano', 0.9)[0].rotulo).toBe('Consumo · todos os anos');
  });

  it('sem total não mostra número', () => {
    expect(numerosDoConsumo({ total: null, media: null, partes: [] }, 'kwh', 'dia', 0.9)).toEqual([]);
  });
});

describe('consumoRecente', () => {
  const kwhs = (dias: ArResumoDia[], aparelho: string, hoje: string) =>
    consumoRecente(dias, aparelho, hoje).map((c) => c.kwh);
  const dias = [
    resumo('2026-11-30', 'sala', 60, 100),
    resumo('2026-12-01', 'sala', 60, 10),
    resumo('2026-12-13', 'sala', 60, 5),
    resumo('2026-12-14', 'quarto', 60, 2),
    resumo('2026-12-16', 'sala', 60, 1.234),
    resumo('2026-12-16', 'quarto', 60, 0.5),
  ];

  it('em todos soma os ares de hoje, da semana desde segunda e do mês desde o dia 1º', () => {
    expect(consumoRecente(dias, 'todos', '2026-12-16')).toEqual([
      { rotulo: 'Hoje', kwh: 1.73 },
      { rotulo: 'Esta semana', kwh: 3.73 },
      { rotulo: 'Este mês', kwh: 18.73 },
    ]);
  });

  it('com um ar escolhido soma só ele', () => {
    expect(kwhs(dias, 'quarto', '2026-12-16')).toEqual([0.5, 2.5, 2.5]);
  });

  it('na segunda a semana começa hoje e no domingo ainda é a da segunda anterior', () => {
    const ateSegunda = dias.filter((d) => d.data <= '2026-12-14');
    expect(kwhs(ateSegunda, 'todos', '2026-12-14')).toEqual([2, 2, 17]);
    expect(kwhs(dias, 'todos', '2026-12-20')).toEqual([null, 3.73, 18.73]);
  });

  it('a semana atravessa a virada do ano e o mês não', () => {
    const virada = [resumo('2026-12-28', 'sala', 60, 3), resumo('2027-01-01', 'sala', 60, 1)];
    expect(kwhs(virada, 'todos', '2027-01-01')).toEqual([1, 4, 1]);
  });

  it('zero medido é zero e sem medição é nulo', () => {
    expect(kwhs([resumo('2026-12-16', 'sala', 0, 0)], 'todos', '2026-12-16')).toEqual([0, 0, 0]);
    expect(kwhs([resumo('2026-12-16', 'sala', 60)], 'todos', '2026-12-16')).toEqual([null, null, null]);
    expect(kwhs([], 'todos', '2026-12-16')).toEqual([null, null, null]);
  });
});

describe('desdeODia', () => {
  it('deixa os dias a partir da data, incluindo ela', () => {
    const dias = [resumo('2026-11-30', 'sala', 1), resumo('2026-12-01', 'sala', 1), resumo('2026-12-02', 'sala', 1)];
    expect(desdeODia(dias, '2026-12-01').map((d) => d.data)).toEqual(['2026-12-01', '2026-12-02']);
    expect(desdeODia([], '2026-12-01')).toEqual([]);
  });
});

describe('comTotal', () => {
  const nomes: [string, string][] = [
    ['sala', 'Sala'],
    ['quarto', 'Quarto'],
  ];

  it('soma os ares visíveis de cada linha, sem sobra de ponto flutuante', () => {
    expect(comTotal([{ mes: 'jan/26', sala: 0.1, quarto: 0.2 }], nomes)).toEqual([
      { mes: 'jan/26', sala: 0.1, quarto: 0.2, total: 0.3 },
    ]);
  });

  it('com um ar visível o total é só dele', () => {
    expect(comTotal([{ mes: 'jan/26', sala: 1, quarto: 2 }], [['quarto', 'Quarto']])[0].total).toBe(2);
  });

  it('zero medido tem total zero e linha sem medição não tem total', () => {
    expect(comTotal([{ mes: 'jan/26', sala: 0 }, { mes: 'fev/26' }], nomes)).toEqual([
      { mes: 'jan/26', sala: 0, total: 0 },
      { mes: 'fev/26' },
    ]);
    expect(comTotal([], nomes)).toEqual([]);
  });
});
