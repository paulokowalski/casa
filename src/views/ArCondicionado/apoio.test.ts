import { describe, expect, it } from 'vitest';
import {
  reguaDoEsforco,
  resumoDeHoje,
  rotuloDoEsforco,
  custoEmReais,
  esforcoDoCompressor,
  horasPorDia,
  kwhPorDia,
  modoLegivel,
  temperaturaAjustada,
  modoDaSelecao,
  proximaTemperatura,
  opacidadeDaHora,
  watts,
  diaDoAr,
  severidadeDoAlerta,
  consumoPorHora,
  faixasNoMaximo,
  diaVizinho,
} from './apoio';
import { formatCurrency } from '../../utils/format';
import type { ArDia, ArResumoDia } from '../../types/arCondicionado';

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

describe('severidadeDoAlerta', () => {
  it('crítico é erro, atenção é aviso e aviso é informação', () => {
    expect(severidadeDoAlerta('CRITICO')).toBe('error');
    expect(severidadeDoAlerta('ATENCAO')).toBe('warning');
    expect(severidadeDoAlerta('AVISO')).toBe('info');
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

describe('resumoDeHoje', () => {
  it('junta o tempo ligado, o consumo e o custo', () => {
    expect(resumoDeHoje(190, 3.1, false, 0.9)).toBe(`3h 10min · 3,1 kWh · ${formatCurrency(2.79)}`);
  });

  it('sem medição de potência fica só o tempo', () => {
    expect(resumoDeHoje(0, null, false, 0.9)).toBe('0min');
  });

  it('avisa quando a leitura não é recente', () => {
    expect(resumoDeHoje(60, null, true, 0.9)).toBe('1h · sem leitura recente');
  });
});

describe('rotuloDoEsforco', () => {
  it('junta o esforço, o tempo no máximo e a potência de agora', () => {
    expect(rotuloDoEsforco('Máximo', 40, 1169)).toBe('Máximo há 40min · 1.169 W');
  });

  it('sem tempo no máximo nem potência fica só o esforço', () => {
    expect(rotuloDoEsforco('Desligado', 0, null)).toBe('Desligado');
  });

  it('potência zero ainda aparece', () => {
    expect(rotuloDoEsforco('Desligado', 0, 0)).toBe('Desligado · 0 W');
  });
});

describe('diaDoAr', () => {
  const ponto = (horario: string, potencia: number | null, ligado = 1) => ({
    horario,
    potencia,
    ligado,
    ajustado: 23,
    ambiente: 25,
  });
  const resumoSala = resumo('2026-12-17', 'sala', 'Sala', 3, 0.03);
  const dia = {
    data: '2026-12-17',
    aparelhos: [
      {
        resumo: resumoSala,
        noMaximo: [{ inicio: '2026-12-17T10:01:00', fim: '2026-12-17T10:03:00', minutos: 2 }],
        pontos: [ponto('10:00', 1200), ponto('10:01', 600), ponto('10:02', 5, 0), ponto('10:03', null)],
      },
      { resumo: resumo('2026-12-17', 'quarto', 'Quarto', 1), noMaximo: [], pontos: [ponto('10:00', null)] },
      { resumo: resumo('2026-12-17', 'escritorio', 'Escritório', 0), noMaximo: [], pontos: [] },
    ],
  } as ArDia;

  it('junta o resumo, os pontos, as faixas, o pico, a média ligado e o consumo por hora do ar', () => {
    const d = diaDoAr(dia, 'sala');
    expect(d).toMatchObject({
      resumo: resumoSala,
      pontos: dia.aparelhos[0].pontos,
      faixas: [{ de: '10:01', ate: '10:02' }],
      pico: 1200,
      mediaLigado: 900,
    });
    expect(d?.porHora[10]).toEqual({ hora: '10h', kwh: 0.03 });
  });

  it('ar sem potência medida ainda tem os pontos de temperatura, sem pico, média nem consumo por hora', () => {
    expect(diaDoAr(dia, 'quarto')).toMatchObject({ pico: null, mediaLigado: null, porHora: [] });
    expect(diaDoAr(dia, 'quarto')?.pontos).toHaveLength(1);
  });

  it('ar sem leitura no dia ou fora da resposta não tem dia', () => {
    expect(diaDoAr(dia, 'escritorio')).toBeNull();
    expect(diaDoAr(dia, 'garagem')).toBeNull();
  });

  it('desligado o dia todo tem pico do standby e nenhuma média ligado', () => {
    const desligado = { data: '2026-12-17', aparelhos: [{ ...dia.aparelhos[0], pontos: [ponto('10:00', 5, 0)] }] };
    expect(diaDoAr(desligado as ArDia, 'sala')).toMatchObject({ pico: 5, mediaLigado: null });
  });
});

describe('consumoPorHora', () => {
  const ponto = (horario: string, potencia: number | null) => ({
    horario,
    potencia,
    ligado: 1,
    ajustado: null,
    ambiente: null,
  });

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

describe('diaVizinho', () => {
  it('anda um dia para trás e para frente, virando mês e ano', () => {
    expect(diaVizinho('2026-12-14', -1)).toBe('2026-12-13');
    expect(diaVizinho('2026-12-31', 1)).toBe('2027-01-01');
    expect(diaVizinho('2026-03-01', -1)).toBe('2026-02-28');
  });
});
