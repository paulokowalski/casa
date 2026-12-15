import { describe, expect, it } from 'vitest';
import {
  reguaDoEsforco,
  consumoAcumulado,
  consumoPorHora,
  custoEmReais,
  diaVizinho,
  estatisticasDePotencia,
  resumoDoPeriodo,
  esforcoDoCompressor,
  faixasNoMaximo,
  horasPorDia,
  kwhPorDia,
  modoLegivel,
  temperaturaAjustada,
  modoDaSelecao,
  proximaTemperatura,
  opacidadeDaHora,
  tomDoAlerta,
  watts,
} from './apoio';
import type { ArPonto, ArResumoDia } from '../../types/arCondicionado';

const resumo = (
  data: string,
  aparelho: string,
  nome: string,
  minutosLigado: number,
  kwh: number | null = null,
): ArResumoDia => ({
  data,
  aparelho,
  nome,
  minutosLigado,
  minutosNoMaximo: 0,
  minutosComDados: 1440,
  menorAjustado: null,
  maiorAmbiente: null,
  kwh,
});

describe('esforcoDoCompressor', () => {
  it('vai de desligado a máximo, com o tom de cada nível', () => {
    expect(esforcoDoCompressor('DESLIGADO')).toEqual({ rotulo: 'Desligado', tom: 'neutral', percentual: 0 });
    expect(esforcoDoCompressor('BAIXO')).toEqual({ rotulo: 'Baixo', tom: 'success', percentual: 25 });
    expect(esforcoDoCompressor('MEDIO')).toEqual({ rotulo: 'Médio', tom: 'warning', percentual: 60 });
    expect(esforcoDoCompressor('MAXIMO')).toEqual({ rotulo: 'Máximo', tom: 'error', percentual: 100 });
  });

  it('sem dados não mostra barra', () => {
    expect(esforcoDoCompressor('SEM_DADOS')).toEqual({ rotulo: 'Sem dados', tom: 'neutral', percentual: 0 });
  });
});

describe('tomDoAlerta', () => {
  it('crítico é erro, atenção é aviso e aviso é informação', () => {
    expect(tomDoAlerta('CRITICO')).toBe('error');
    expect(tomDoAlerta('ATENCAO')).toBe('warning');
    expect(tomDoAlerta('AVISO')).toBe('info');
  });
});

describe('modoLegivel', () => {
  it('traduz os modos do Home Assistant', () => {
    expect(modoLegivel('cool')).toBe('Resfriando');
    expect(modoLegivel('heat')).toBe('Aquecendo');
    expect(modoLegivel('dry')).toBe('Desumidificando');
    expect(modoLegivel('fan_only')).toBe('Só ventilador');
    expect(modoLegivel('auto')).toBe('Automático');
    expect(modoLegivel('heat_cool')).toBe('Automático');
    expect(modoLegivel('off')).toBe('Desligado');
  });

  it('fora do ar ou modo desconhecido vira "Sem conexão"', () => {
    expect(modoLegivel('unavailable')).toBe('Sem conexão');
    expect(modoLegivel('unknown')).toBe('Sem conexão');
    expect(modoLegivel('turbo')).toBe('Sem conexão');
  });
});

describe('horasPorDia', () => {
  it('sem dias não tem barras', () => {
    expect(horasPorDia([])).toEqual([]);
  });

  it('junta os aparelhos por dia, do mais antigo ao mais novo, em horas com uma casa', () => {
    const r = horasPorDia([
      resumo('2026-12-14', 'climate.q', 'Quarto', 545),
      resumo('2026-12-14', 'climate.s', 'Sala', 0),
      resumo('2026-12-13', 'climate.q', 'Quarto', 1080),
    ]);
    expect(r).toEqual([
      { data: '2026-12-13', dia: '13/12', 'climate.q': 18 },
      { data: '2026-12-14', dia: '14/12', 'climate.q': 9.1, 'climate.s': 0 },
    ]);
  });

  it('atravessa a virada do ano em ordem', () => {
    const r = horasPorDia([resumo('2027-01-01', 'climate.q', 'Q', 60), resumo('2026-12-31', 'climate.q', 'Q', 30)]);
    expect(r.map((d) => d.dia)).toEqual(['31/12', '01/01']);
  });
});

describe('faixasNoMaximo', () => {
  it('vai do primeiro ao último minuto no máximo (o fim da API é o minuto seguinte)', () => {
    expect(
      faixasNoMaximo([
        { inicio: '2026-12-14T12:20:00', fim: '2026-12-14T15:01:00', minutos: 161 },
        { inicio: '2026-12-14T16:00:00', fim: '2026-12-14T17:00:00', minutos: 60 },
      ]),
    ).toEqual([
      { de: '12:20', ate: '15:00' },
      { de: '16:00', ate: '16:59' },
    ]);
  });

  it('período que acaba à meia-noite termina às 23:59', () => {
    expect(faixasNoMaximo([{ inicio: '2026-12-14T23:00:00', fim: '2026-12-15T00:00:00', minutos: 60 }])).toEqual([
      { de: '23:00', ate: '23:59' },
    ]);
  });

  it('sem períodos não tem faixas', () => {
    expect(faixasNoMaximo([])).toEqual([]);
  });
});

describe('opacidadeDaHora', () => {
  it('cresce com o percentual ligado', () => {
    expect(opacidadeDaHora(0)).toBe(0.08);
    expect(opacidadeDaHora(50)).toBeCloseTo(0.54);
    expect(opacidadeDaHora(100)).toBe(1);
  });

  it('hora sem leitura não tem cor', () => {
    expect(opacidadeDaHora(null)).toBe(0);
  });
});

describe('kwhPorDia', () => {
  it('junta o consumo dos aparelhos por dia, do mais antigo ao mais novo', () => {
    const r = kwhPorDia([
      resumo('2026-12-14', 'climate.q', 'Quarto', 545, 6.43),
      resumo('2026-12-14', 'climate.s', 'Sala', 0, 0.1),
      resumo('2026-12-13', 'climate.q', 'Quarto', 1080, 12),
    ]);
    expect(r).toEqual([
      { data: '2026-12-13', dia: '13/12', 'climate.q': 12 },
      { data: '2026-12-14', dia: '14/12', 'climate.q': 6.43, 'climate.s': 0.1 },
    ]);
  });

  it('aparelho sem medição fica de fora e dia sem nenhuma medição some', () => {
    const r = kwhPorDia([
      resumo('2026-12-13', 'climate.q', 'Quarto', 600, null),
      resumo('2026-12-14', 'climate.q', 'Quarto', 600, 3),
      resumo('2026-12-14', 'climate.f', 'Filho', 60, null),
    ]);
    expect(r).toEqual([{ data: '2026-12-14', dia: '14/12', 'climate.q': 3 }]);
  });

  it('sem dias não tem barras', () => {
    expect(kwhPorDia([])).toEqual([]);
  });
});

describe('custoEmReais', () => {
  it('multiplica o consumo pela tarifa, em centavos', () => {
    expect(custoEmReais(6.43, 0.93)).toBe(5.98);
    expect(custoEmReais(0, 0.93)).toBe(0);
  });

  it('sem medição não tem custo', () => {
    expect(custoEmReais(null, 0.93)).toBeNull();
  });
});

describe('watts', () => {
  it('mostra a potência inteira com separador de milhar', () => {
    expect(watts(1169.4)).toBe('1.169 W');
    expect(watts(5)).toBe('5 W');
    expect(watts(0)).toBe('0 W');
  });

  it('sem medição mostra traço', () => {
    expect(watts(null)).toBe('—');
  });
});

const ponto = (horario: string, potencia: number | null, ligado: number | null = 1): ArPonto => ({
  horario,
  ligado,
  ajustado: 25,
  ambiente: 26,
  esforco: 'MEDIO',
  potencia,
});

describe('estatisticasDePotencia', () => {
  it('pega o pico e a média só dos minutos ligado com potência', () => {
    const pontos = [ponto('10:00', 1200), ponto('10:01', 600), ponto('10:02', 5, 0), ponto('10:03', null)];
    expect(estatisticasDePotencia(pontos)).toEqual({ pico: 1200, mediaLigado: 900 });
  });

  it('fica sem valores quando o ar não mede potência', () => {
    expect(estatisticasDePotencia([ponto('10:00', null)])).toEqual({ pico: null, mediaLigado: null });
    expect(estatisticasDePotencia([])).toEqual({ pico: null, mediaLigado: null });
  });

  it('desligado o dia todo tem pico do standby e nenhuma média ligado', () => {
    expect(estatisticasDePotencia([ponto('10:00', 5, 0), ponto('10:01', 4, 0)])).toEqual({
      pico: 5,
      mediaLigado: null,
    });
  });
});

describe('consumoAcumulado', () => {
  it('soma a energia de cada minuto em kWh ao longo do dia', () => {
    expect(consumoAcumulado([ponto('10:00', 1200), ponto('10:01', null), ponto('10:02', 600)])).toEqual([
      { horario: '10:00', kwh: 0.02 },
      { horario: '10:02', kwh: 0.03 },
    ]);
  });

  it('sem potência não tem curva', () => {
    expect(consumoAcumulado([ponto('10:00', null)])).toEqual([]);
  });
});

describe('consumoPorHora', () => {
  it('soma os kWh de cada hora e deixa sem valor as horas sem medição', () => {
    const horas = consumoPorHora([ponto('00:10', 60000), ponto('00:59', 60000), ponto('23:00', 30000)]);
    expect(horas).toHaveLength(24);
    expect(horas[0]).toEqual({ hora: '00h', kwh: 2 });
    expect(horas[1]).toEqual({ hora: '01h', kwh: null });
    expect(horas[23]).toEqual({ hora: '23h', kwh: 0.5 });
  });

  it('sem nenhuma medição devolve lista vazia', () => {
    expect(consumoPorHora([ponto('10:00', null)])).toEqual([]);
  });
});

describe('resumoDoPeriodo', () => {
  it('soma o consumo de cada ar, o custo, a parte de cada um e a média por dia medido', () => {
    const r = resumoDoPeriodo(
      [
        resumo('2026-12-13', 'q', 'Quarto', 600, 6),
        resumo('2026-12-14', 'q', 'Quarto', 600, 3),
        resumo('2026-12-14', 's', 'Sala', 60, 1),
        resumo('2026-12-12', 's', 'Sala', 60, null),
      ],
      0.93,
    );
    expect(r).toEqual({
      totalKwh: 10,
      totalReais: 9.3,
      mediaPorDia: 5,
      aparelhos: [
        { aparelho: 'q', nome: 'Quarto', kwh: 9, reais: 8.37, percentual: 90 },
        { aparelho: 's', nome: 'Sala', kwh: 1, reais: 0.93, percentual: 10 },
      ],
    });
  });

  it('sem medição de consumo fica tudo sem valor', () => {
    expect(resumoDoPeriodo([resumo('2026-12-14', 'q', 'Quarto', 600)], 0.93)).toEqual({
      totalKwh: null,
      totalReais: null,
      mediaPorDia: null,
      aparelhos: [],
    });
  });
});

describe('diaVizinho', () => {
  it('anda um dia para trás e para frente, virando mês e ano', () => {
    expect(diaVizinho('2026-12-14', -1)).toBe('2026-12-13');
    expect(diaVizinho('2026-12-31', 1)).toBe('2027-01-01');
    expect(diaVizinho('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('reguaDoEsforco', () => {
  it('diz de onde vem o 100% do esforço', () => {
    expect(reguaDoEsforco(null, null)).toBe('pela temperatura (sem potência de referência)');
    expect(reguaDoEsforco(1500, 1500)).toBe('100% = 1.500 W, da etiqueta');
    expect(reguaDoEsforco(1500, 1623.4)).toBe('100% = 1.623 W, do histórico de 30 dias');
    expect(reguaDoEsforco(null, 1623)).toBe('100% = 1.623 W, do histórico de 30 dias');
  });
});

describe('temperaturaAjustada', () => {
  it('sobe e desce um grau a partir do ajustado', () => {
    expect(temperaturaAjustada(23, 1)).toBe(24);
    expect(temperaturaAjustada(23.5, -1)).toBe(22.5);
  });

  it('fica entre 16 e 30 °C', () => {
    expect(temperaturaAjustada(16, -1)).toBe(16);
    expect(temperaturaAjustada(30, 1)).toBe(30);
    expect(temperaturaAjustada(40, -1)).toBe(30);
  });

  it('sem ajuste lido parte de 24 °C', () => {
    expect(temperaturaAjustada(null, 1)).toBe(25);
  });
});

describe('proximaTemperatura', () => {
  it('sem comando pendente parte do ajustado lido', () => {
    expect(proximaTemperatura(23, null, 1)).toBe(24);
  });

  it('toques seguidos somam a partir do último enviado enquanto a leitura não muda', () => {
    expect(proximaTemperatura(23, { de: 23, valor: 25 }, 1)).toBe(26);
    expect(proximaTemperatura(23, { de: 23, valor: 25 }, -1)).toBe(24);
  });

  it('leitura nova descarta o pendente', () => {
    expect(proximaTemperatura(26, { de: 23, valor: 25 }, 1)).toBe(27);
  });

  it('pendente com ajustado nulo vale até chegar leitura', () => {
    expect(proximaTemperatura(null, { de: null, valor: 25 }, 1)).toBe(26);
  });

  it('continua presa entre 16 e 30 °C', () => {
    expect(proximaTemperatura(29, { de: 29, valor: 30 }, 1)).toBe(30);
  });
});

describe('modoDaSelecao', () => {
  it('modo da lista aparece selecionado', () => {
    expect(modoDaSelecao('cool')).toBe('cool');
    expect(modoDaSelecao('fan_only')).toBe('fan_only');
  });

  it('heat_cool aparece como Automático', () => {
    expect(modoDaSelecao('heat_cool')).toBe('auto');
  });

  it('desligado ou sem conexão deixa a seleção vazia', () => {
    expect(modoDaSelecao('off')).toBe('');
    expect(modoDaSelecao('unavailable')).toBe('');
  });
});
