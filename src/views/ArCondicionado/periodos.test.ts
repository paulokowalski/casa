import { describe, expect, it } from 'vitest';
import {
  comTotal,
  type Linha,
  linhasPorDia,
  linhasPorHora,
  medidaDoAparelho,
  numeroDaMaiorHora,
  numeroDaMedia,
  numerosDoConsumo,
  resumoDasLinhas,
  textoDoValor,
} from './periodos';
import { formatCurrency } from '../../utils/format';
import type { ArDia, ArResumoDia } from '../../types/arCondicionado';

const resumo = (data: string, aparelho: string, minutosLigado: number, kwh: number | null = null): ArResumoDia => ({
  data,
  aparelho,
  nome: aparelho,
  minutosLigado,
  minutosNoMaximo: 0,
  minutosComDados: 1440,
  menorAjustado: null,
  maiorAmbiente: null,
  minutosSemPotencia: 0,
  kwh,
});

const NOMES: [string, string][] = [
  ['sala', 'Sala'],
  ['quarto', 'Quarto'],
];

describe('linhasPorDia', () => {
  const dias = [resumo('2026-12-16', 'sala', 60, 1), resumo('2026-12-14', 'quarto', 90, 2)];
  const periodo = { de: '2026-12-14', ate: '2026-12-16' };

  it('tem uma linha por dia do período, em ordem, e o dia sem leitura fica vazio', () => {
    expect(linhasPorDia(dias, periodo, 'kwh', 'todos')).toEqual([
      { data: '2026-12-14', dia: '14/12', quarto: 2 },
      { data: '2026-12-15', dia: '15/12' },
      { data: '2026-12-16', dia: '16/12', sala: 1 },
    ]);
  });

  it('com um ar escolhido deixa só ele', () => {
    expect(linhasPorDia(dias, periodo, 'horas', 'quarto')).toEqual([
      { data: '2026-12-14', dia: '14/12', quarto: 1.5 },
      { data: '2026-12-15', dia: '15/12' },
      { data: '2026-12-16', dia: '16/12' },
    ]);
  });

  it('ignora leitura de fora do período', () => {
    expect(linhasPorDia(dias, { de: '2026-12-15', ate: '2026-12-15' }, 'kwh', 'todos')).toEqual([
      { data: '2026-12-15', dia: '15/12' },
    ]);
  });
});

describe('linhasPorHora', () => {
  const ponto = (horario: string, potencia: number | null, ligado: number | null = 1) => ({
    horario,
    potencia,
    ligado,
    ajustado: null,
    ambiente: null,
  });
  const dia: ArDia = {
    data: '2026-12-16',
    aparelhos: [
      {
        resumo: resumo('2026-12-16', 'sala', 3, 2.5),
        noMaximo: [],
        pontos: [ponto('00:10', 60000), ponto('00:59', 60000), ponto('23:00', 30000, 0)],
      },
      {
        resumo: resumo('2026-12-16', 'quarto', 3),
        noMaximo: [],
        pontos: [ponto('00:00', null), ponto('00:01', null), ponto('00:02', null), ponto('01:00', null, null)],
      },
    ],
  };

  it('soma os kWh de cada hora por ar e deixa sem valor a hora sem medição', () => {
    const linhas = linhasPorHora(dia, 'kwh', 'todos');
    expect(linhas).toHaveLength(24);
    expect(linhas[0]).toEqual({ hora: '0h', sala: 2 });
    expect(linhas[1]).toEqual({ hora: '1h' });
    expect(linhas[23]).toEqual({ hora: '23h', sala: 0.5 });
  });

  it('em horas soma os minutos ligados; desligado é zero e sem leitura fica sem valor', () => {
    const linhas = linhasPorHora(dia, 'horas', 'todos');
    expect(linhas[0]).toEqual({ hora: '0h', sala: 0.033, quarto: 0.05 });
    expect(linhas[1]).toEqual({ hora: '1h' });
    expect(linhas[23]).toEqual({ hora: '23h', sala: 0 });
  });

  it('com um ar escolhido deixa só ele', () => {
    expect(linhasPorHora(dia, 'horas', 'quarto')[0]).toEqual({ hora: '0h', quarto: 0.05 });
  });

  it('dia sem aparelho tem as 24 horas vazias', () => {
    const vazio = linhasPorHora({ data: '2026-12-16', aparelhos: [] }, 'kwh', 'todos');
    expect(vazio).toHaveLength(24);
    expect(vazio.every((l) => Object.keys(l).length === 1)).toBe(true);
  });
});

describe('resumoDasLinhas', () => {
  it('soma o total, faz a média só das linhas com valor e ordena quem mais pesa', () => {
    const r = resumoDasLinhas([{ dia: '1', sala: 1, quarto: 3.5 }, { dia: '2' }, { dia: '3', sala: 1.5 }], NOMES);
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
    expect(resumoDasLinhas([{ data: '2026-01-01', dia: '01/01', sala: 2 }], NOMES).partes).toEqual([
      { aparelho: 'sala', nome: 'Sala', valor: 2, percentual: 100 },
    ]);
  });

  it('sem valor nenhum não tem total nem média', () => {
    expect(resumoDasLinhas([{ dia: '1' }], NOMES)).toEqual({ total: null, media: null, partes: [] });
  });

  it('total zero não divide por zero', () => {
    expect(resumoDasLinhas([{ dia: '1', sala: 0 }], NOMES).partes[0].percentual).toBe(0);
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
  const quarto = { aparelho: 'quarto', nome: 'Quarto', valor: 30, percentual: 75 };
  const sala = { aparelho: 'sala', nome: 'Sala', valor: 10, percentual: 25 };
  const doisAres = { total: 40, media: 4, partes: [quarto, sala] };
  const umAr = { total: 30, media: 3, partes: [quarto] };

  it('consumo mostra o total do período, quantos ares somou e o custo', () => {
    expect(numerosDoConsumo(doisAres, 'kwh', '18/12 a 22/12', 0.9)).toEqual([
      { rotulo: 'Consumo · 18/12 a 22/12', valor: '40 kWh', detalhe: 'soma de 2 ares' },
      { rotulo: 'Custo', valor: formatCurrency(36) },
    ]);
  });

  it('um ar só não fala em soma', () => {
    expect(numerosDoConsumo(umAr, 'kwh', 'hoje', 0.9)).toEqual([
      { rotulo: 'Consumo · hoje', valor: '30 kWh', detalhe: undefined },
      { rotulo: 'Custo', valor: formatCurrency(27) },
    ]);
  });

  it('uso mostra o mais usado no lugar do custo, e um ar só não repete o nome', () => {
    expect(numerosDoConsumo(doisAres, 'horas', 'hoje', 0.9)).toEqual([
      { rotulo: 'Uso · hoje', valor: '40 h', detalhe: 'soma de 2 ares' },
      { rotulo: 'Mais usado', valor: 'Quarto' },
    ]);
    expect(numerosDoConsumo(umAr, 'horas', 'hoje', 0.9)).toEqual([
      { rotulo: 'Uso · hoje', valor: '30 h', detalhe: undefined },
    ]);
  });

  it('sem total não mostra número', () => {
    expect(numerosDoConsumo({ total: null, media: null, partes: [] }, 'kwh', 'hoje', 0.9)).toEqual([]);
  });
});

describe('numeroDaMedia', () => {
  it('em kWh traz o custo e em horas não', () => {
    expect(numeroDaMedia(3, 'kwh', 0.9)).toEqual({
      rotulo: 'Média por dia',
      valor: '3 kWh',
      detalhe: formatCurrency(2.7),
    });
    expect(numeroDaMedia(1.5, 'horas', 0.9)).toEqual({
      rotulo: 'Média por dia',
      valor: '1,5 h',
      detalhe: undefined,
    });
  });
});

describe('numeroDaMaiorHora', () => {
  it('é a hora de maior total; no empate, a primeira', () => {
    const barras: Linha[] = [
      { hora: '0h', total: 0.2 },
      { hora: '1h' },
      { hora: '2h', total: 0.8 },
      { hora: '3h', total: 0.8 },
    ];
    expect(numeroDaMaiorHora(barras, 'kwh')).toEqual({ rotulo: 'Maior hora', valor: '2h', detalhe: '0,8 kWh' });
  });

  it('sem consumo em hora nenhuma mostra traço', () => {
    const semHora = { rotulo: 'Maior hora', valor: '—' };
    expect(numeroDaMaiorHora([{ hora: '0h', total: 0 }, { hora: '1h' }], 'kwh')).toEqual(semHora);
    expect(numeroDaMaiorHora([], 'kwh')).toEqual(semHora);
  });
});

describe('comTotal', () => {
  it('soma os ares visíveis de cada linha, sem sobra de ponto flutuante', () => {
    expect(comTotal([{ dia: '01/01', sala: 0.1, quarto: 0.2 }], NOMES)).toEqual([
      { dia: '01/01', sala: 0.1, quarto: 0.2, total: 0.3 },
    ]);
  });

  it('com um ar visível o total é só dele', () => {
    expect(comTotal([{ dia: '01/01', sala: 1, quarto: 2 }], [['quarto', 'Quarto']])[0].total).toBe(2);
  });

  it('zero medido tem total zero e linha sem medição não tem total', () => {
    expect(comTotal([{ dia: '01/01', sala: 0 }, { dia: '02/01' }], NOMES)).toEqual([
      { dia: '01/01', sala: 0, total: 0 },
      { dia: '02/01' },
    ]);
    expect(comTotal([], NOMES)).toEqual([]);
  });
});
