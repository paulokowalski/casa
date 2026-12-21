import { describe, expect, it } from 'vitest';
import {
  aparelhoDaEscolha,
  aparelhosVisiveis,
  celulaDaHora,
  colunaDaHora,
  corDaSerie,
  custoDoDia,
  grauDoEixo,
  grauOuTraco,
  kwhLegivel,
  legendaDasFaixas,
  quandoDoDia,
  tituloDoDia,
  totalDaBarra,
  tituloDoGraficoDoConsumo,
  tituloDaListaDoConsumo,
  valorDoEixoDoConsumo,
} from './rotulos';
import { colors } from '../../styles/colors';
import { formatCurrency } from '../../utils/format';

describe('grauOuTraco', () => {
  it('mostra os graus com uma casa', () => {
    expect(grauOuTraco(23.5)).toBe('23,5 °C');
    expect(grauOuTraco(0)).toBe('0,0 °C');
    expect(grauOuTraco(-2)).toBe('-2,0 °C');
  });

  it('sem leitura é traço', () => {
    expect(grauOuTraco(null)).toBe('—');
  });
});

describe('corDaSerie', () => {
  it('cada ar pega a cor da sua posição', () => {
    expect(corDaSerie(0)).toBe(colors.chart.series[0]);
    expect(corDaSerie(1)).toBe(colors.chart.series[1]);
  });

  it('depois da última cor volta para a primeira', () => {
    expect(corDaSerie(colors.chart.series.length)).toBe(colors.chart.series[0]);
    expect(corDaSerie(colors.chart.series.length + 1)).toBe(colors.chart.series[1]);
  });
});

describe('kwhLegivel', () => {
  it('mostra os kWh com vírgula', () => {
    expect(kwhLegivel(3.25)).toBe('3,25 kWh');
    expect(kwhLegivel(0)).toBe('0 kWh');
  });

  it('sem medição é traço', () => {
    expect(kwhLegivel(null)).toBe('—');
  });
});

describe('custoDoDia', () => {
  it('é o custo do consumo do dia na tarifa', () => {
    expect(custoDoDia(2, 0.8)).toBe(formatCurrency(1.6));
    expect(custoDoDia(0, 0.8)).toBe(formatCurrency(0));
  });

  it('sem consumo medido não mostra custo', () => {
    expect(custoDoDia(null, 0.8)).toBeUndefined();
  });
});

describe('quandoDoDia e tituloDoDia', () => {
  it('o dia de hoje é "hoje" e "Hoje"', () => {
    expect(quandoDoDia('2026-12-17', '2026-12-17')).toBe('hoje');
    expect(tituloDoDia('2026-12-17', '2026-12-17')).toBe('Hoje');
  });

  it('outro dia mostra a data, inclusive na virada do ano', () => {
    expect(quandoDoDia('2026-12-16', '2026-12-17')).toBe('em 16/12/2026');
    expect(tituloDoDia('2026-12-16', '2026-12-17')).toBe('16/12/2026');
    expect(quandoDoDia('2025-12-31', '2026-01-01')).toBe('em 31/12/2025');
    expect(tituloDoDia('2025-12-31', '2026-01-01')).toBe('31/12/2025');
  });
});

describe('legendaDasFaixas', () => {
  it('com faixas no máximo explica as faixas vermelhas', () => {
    expect(legendaDasFaixas([{ de: '10:00', ate: '10:30' }])).toBe(' · faixas vermelhas = compressor no máximo');
  });

  it('sem faixas não diz nada', () => {
    expect(legendaDasFaixas([])).toBe('');
  });
});

describe('grauDoEixo', () => {
  it('arredonda para uma casa e põe o símbolo de grau', () => {
    expect(grauDoEixo(23.46)).toBe('23,5°');
    expect(grauDoEixo(24)).toBe('24°');
    expect(grauDoEixo(-1.25)).toBe('-1,2°');
  });
});

describe('aparelhoDaEscolha', () => {
  const nomes: [string, string][] = [
    ['sala', 'Sala'],
    ['quarto', 'Quarto'],
  ];

  it('mantém o ar escolhido que ainda existe', () => {
    expect(aparelhoDaEscolha(nomes, 'quarto')).toBe('quarto');
  });

  it('todos continua todos', () => {
    expect(aparelhoDaEscolha(nomes, 'todos')).toBe('todos');
  });

  it('ar que sumiu da lista volta para todos', () => {
    expect(aparelhoDaEscolha(nomes, 'escritorio')).toBe('todos');
    expect(aparelhoDaEscolha([], 'sala')).toBe('todos');
  });
});

describe('aparelhosVisiveis', () => {
  const nomes: [string, string][] = [
    ['sala', 'Sala'],
    ['quarto', 'Quarto'],
  ];

  it('todos mostra todos os ares, na mesma ordem', () => {
    expect(aparelhosVisiveis(nomes, 'todos')).toEqual(nomes);
  });

  it('um ar mostra só ele', () => {
    expect(aparelhosVisiveis(nomes, 'quarto')).toEqual([['quarto', 'Quarto']]);
  });

  it('sem ares não mostra nada', () => {
    expect(aparelhosVisiveis([], 'todos')).toEqual([]);
  });
});

describe('textos do gráfico de consumo', () => {
  it('em kWh', () => {
    expect(tituloDoGraficoDoConsumo('kwh', 'todos')).toBe('kWh, somando os ares');
    expect(tituloDoGraficoDoConsumo('kwh', 'sala')).toBe('kWh');
    expect(tituloDaListaDoConsumo('kwh')).toBe('Quem mais consome');
    expect(valorDoEixoDoConsumo('kwh', 1.5)).toBe('1.5');
  });

  it('em horas ligado', () => {
    expect(tituloDoGraficoDoConsumo('horas', 'todos')).toBe('Horas ligado, somando os ares');
    expect(tituloDoGraficoDoConsumo('horas', 'sala')).toBe('Horas ligado');
    expect(tituloDaListaDoConsumo('horas')).toBe('Quem mais fica ligado');
    expect(valorDoEixoDoConsumo('horas', 6)).toBe('6h');
    expect(valorDoEixoDoConsumo('horas', 0)).toBe('0h');
  });
});

describe('colunaDaHora', () => {
  it('só escreve a hora de 3 em 3', () => {
    expect(colunaDaHora(0)).toBe('0h');
    expect(colunaDaHora(3)).toBe('3h');
    expect(colunaDaHora(21)).toBe('21h');
    expect(colunaDaHora(1)).toBe('');
    expect(colunaDaHora(23)).toBe('');
  });
});

describe('celulaDaHora', () => {
  it('com leitura mostra o percentual ligado', () => {
    expect(celulaDaHora('Sala', 14, 75)).toEqual({ titulo: 'Sala · 14h: 75% ligado', rotulo: '14h: 75%' });
    expect(celulaDaHora('Escritório', 0, 0)).toEqual({ titulo: 'Escritório · 0h: 0% ligado', rotulo: '0h: 0%' });
  });

  it('sem leitura diz que não houve leitura', () => {
    expect(celulaDaHora('Sala', 23, null)).toEqual({ titulo: 'Sala · 23h: sem leitura', rotulo: '23h: sem leitura' });
  });
});

describe('totalDaBarra', () => {
  it('é curto: uma casa abaixo de 100 e inteiro daí em diante', () => {
    expect(totalDaBarra(3.54)).toBe('3,5');
    expect(totalDaBarra(0)).toBe('0');
    expect(totalDaBarra(152.7)).toBe('153');
    expect(totalDaBarra(1234)).toBe('1.234');
  });

  it('sem total não escreve nada', () => {
    expect(totalDaBarra(undefined)).toBe('');
    expect(totalDaBarra(null)).toBe('');
  });
});
