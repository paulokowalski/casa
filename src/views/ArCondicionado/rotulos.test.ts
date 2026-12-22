import { describe, expect, it } from 'vitest';
import {
  aparelhoDaEscolha,
  aparelhosVisiveis,
  celulaDaHora,
  colunaDaHora,
  corDaSerie,
  grauDoEixo,
  grauOuTraco,
  legendaDasFaixas,
  totalDaBarra,
  tituloDoGraficoDoConsumo,
  tituloDaListaDoConsumo,
  valorDoEixoDoConsumo,
} from './rotulos';
import { colors } from '../../styles/colors';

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
    expect(tituloDoGraficoDoConsumo('kwh', 'hora', 'hoje')).toBe('kWh por hora · hoje');
    expect(tituloDoGraficoDoConsumo('kwh', 'dia', '18/12 a 22/12')).toBe('kWh por dia · 18/12 a 22/12');
    expect(tituloDaListaDoConsumo('kwh')).toBe('Quem mais consome');
    expect(valorDoEixoDoConsumo('kwh', 1.5)).toBe('1,5');
  });

  it('em horas ligado', () => {
    expect(tituloDoGraficoDoConsumo('horas', 'hora', 'hoje')).toBe('Horas ligado por hora · hoje');
    expect(tituloDaListaDoConsumo('horas')).toBe('Quem mais fica ligado');
    expect(valorDoEixoDoConsumo('horas', 6)).toBe('6h');
    expect(valorDoEixoDoConsumo('horas', 0.25)).toBe('0,25h');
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

  it('total que arredondaria para zero não aparece como zero', () => {
    expect(totalDaBarra(0.04)).toBe('');
    expect(totalDaBarra(0.05)).toBe('0,1');
  });

  it('sem total não escreve nada', () => {
    expect(totalDaBarra(undefined)).toBe('');
    expect(totalDaBarra(null)).toBe('');
  });
});
