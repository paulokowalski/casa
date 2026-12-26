import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LeituraVentilacao, ServidorDisco, VentilacaoAgora } from '../../../types/servidor';
import {
  alvosDe,
  cartoesDaTomada,
  estadoTomada,
  maisPerto,
  porcentagemLigadaHoje,
  posicaoNoTermometro,
  rodapeDasVentoinhas,
  rodapeDoControle,
  situacao,
  tomDoMaisPerto,
  valorDoMaisPerto,
  type Alvo,
} from './alvosDaVentilacao';

const LIMITE = { liga: 50, desliga: 45 };

function alvo(campos: Partial<Alvo> = {}): Alvo {
  return { id: 'soc', nome: 'SoC', temperatura: 40, limite: LIMITE, ...campos };
}

function leitura(campos: Partial<LeituraVentilacao> = {}): LeituraVentilacao {
  return {
    tomada: 'off',
    precisa: false,
    automatica: true,
    soc: 55,
    hds: 38,
    nvme: 42,
    limiteSoc: { liga: 70, desliga: 60 },
    limiteHds: { liga: 45, desliga: 40 },
    limiteNvme: { liga: 60, desliga: 50 },
    ...campos,
  };
}

function ventilacao(campos: Partial<VentilacaoAgora> = {}): VentilacaoAgora {
  return {
    recebidoEm: '2026-12-19T11:59:00Z',
    desatualizado: false,
    leitura: leitura(),
    desde: null,
    minutosLigadaHoje: 30,
    minutosComDadosHoje: 120,
    ...campos,
  };
}

function disco(campos: Partial<ServidorDisco> = {}): ServidorDisco {
  return {
    nome: 'sda',
    caminho: '/mnt/media',
    total: 1,
    usado: 0,
    pct: 0,
    modelo: 'HD 4TB',
    tipo: 'hdd',
    temperatura: 36,
    estadoTemperatura: 'ativo',
    temperaturaMedia: null,
    temperaturaMax: null,
    ...campos,
  };
}

describe('situacao', () => {
  it('disco em repouso está frio', () => {
    expect(situacao(alvo({ repouso: true }))).toEqual({
      rotulo: 'em repouso',
      tom: 'neutral',
      falta: 'disco parado, frio',
    });
  });

  it('sem temperatura ou sem limite não há leitura', () => {
    expect(situacao(alvo({ temperatura: null })).rotulo).toBe('sem leitura');
    expect(situacao(alvo({ limite: null })).rotulo).toBe('sem leitura');
  });

  it('no limite de ligar liga as ventoinhas', () => {
    expect(situacao(alvo({ temperatura: 50 }))).toEqual({
      rotulo: 'liga as ventoinhas',
      tom: 'error',
      falta: 'acima do limite',
    });
  });

  it('entre desligar e ligar fica na faixa de espera', () => {
    expect(situacao(alvo({ temperatura: 46 }))).toEqual({
      rotulo: 'faixa de espera',
      tom: 'warning',
      falta: 'faltam 4,0 °C para ligar',
    });
  });

  it('leitura antiga não diz se está frio nem quanto falta', () => {
    expect(situacao(alvo({ antigo: true }))).toEqual({
      rotulo: 'leitura antiga',
      tom: 'neutral',
      falta: 'sem leitura nova do Home Assistant',
    });
    expect(situacao(alvo({ antigo: true, temperatura: 60 })).tom).toBe('neutral');
  });

  it('abaixo do desligar está frio', () => {
    expect(situacao(alvo())).toEqual({ rotulo: 'frio', tom: 'success', falta: 'faltam 10,0 °C para ligar' });
  });
});

describe('alvosDe', () => {
  it('um alvo por HD, depois o NVMe e o processador', () => {
    const alvos = alvosDe(ventilacao(), [
      disco(),
      disco({ nome: 'sdb', estadoTemperatura: 'repouso' }),
      disco({ tipo: 'nvme' }),
    ]);
    expect(alvos.map((a) => a.id)).toEqual(['hd-sda', 'hd-sdb', 'nvme', 'soc']);
    expect(alvos[0]).toMatchObject({ nome: 'sda', detalhe: 'HD 4TB', temperatura: 36, repouso: false });
    expect(alvos[1].repouso).toBe(true);
  });

  it('HD sem modelo aparece como HD', () => {
    expect(alvosDe(ventilacao(), [disco({ modelo: null })])[0].detalhe).toBe('HD');
  });

  it('sem a lista de discos usa o HD mais quente da leitura', () => {
    expect(alvosDe(ventilacao(), [])[0]).toMatchObject({ id: 'hds', temperatura: 38, repouso: false });
  });

  it('com o Home Assistant parado, só o que vem dele fica antigo; os HDs são lidos ao vivo', () => {
    const parado = ventilacao({ desatualizado: true });
    expect(alvosDe(parado, [disco()]).map((a) => [a.id, a.antigo])).toEqual([
      ['hd-sda', undefined],
      ['nvme', true],
      ['soc', true],
    ]);
    expect(alvosDe(parado, [])[0]).toMatchObject({ id: 'hds', antigo: true });
    expect(alvosDe(ventilacao(), []).some((a) => a.antigo)).toBe(false);
  });

  it('HD mais quente zerado quer dizer todos em repouso', () => {
    expect(alvosDe(ventilacao({ leitura: leitura({ hds: 0 }) }), [])[0]).toMatchObject({
      temperatura: null,
      repouso: true,
    });
  });
});

describe('maisPerto', () => {
  it('acha o alvo com menos graus até ligar', () => {
    const a = alvo({ id: 'a', temperatura: 40 });
    const b = alvo({ id: 'b', temperatura: 48 });
    expect(maisPerto([a, b])).toEqual({ alvo: b, falta: 2 });
  });

  it('ignora repouso, leitura antiga, sem leitura e sem limite', () => {
    expect(maisPerto([alvo({ antigo: true })])).toBeNull();
    expect(maisPerto([alvo({ repouso: true }), alvo({ temperatura: null }), alvo({ limite: null })])).toBeNull();
  });
});

describe('estadoTomada', () => {
  it('traduz o estado da tomada', () => {
    expect(estadoTomada('on')).toEqual({ rotulo: 'Ligadas', tom: 'info' });
    expect(estadoTomada('off')).toEqual({ rotulo: 'Desligadas', tom: 'neutral' });
    expect(estadoTomada('unavailable')).toEqual({ rotulo: 'Tomada fora do ar', tom: 'error' });
    expect(estadoTomada(undefined)).toEqual({ rotulo: 'Desconhecido', tom: 'warning' });
  });
});

describe('cartoesDaTomada', () => {
  it('com leitura em dia mostra o estado e o controle', () => {
    expect(cartoesDaTomada(ventilacao({ leitura: leitura({ tomada: 'on' }) }))).toEqual({
      ventoinhas: { rotulo: 'Ligadas', tom: 'info' },
      controle: { rotulo: 'Automático', tom: 'success' },
    });
    expect(cartoesDaTomada(ventilacao({ leitura: leitura({ automatica: false }) })).controle).toEqual({
      rotulo: 'Manual',
      tom: 'warning',
    });
  });

  it('com a leitura parada não afirma o estado de nada', () => {
    expect(cartoesDaTomada(ventilacao({ desatualizado: true, leitura: leitura({ tomada: 'on' }) }))).toEqual({
      ventoinhas: { rotulo: 'Sem leitura', tom: 'warning' },
      controle: { rotulo: 'Sem leitura', tom: 'neutral' },
    });
  });

  it('antes da primeira leitura é desconhecido', () => {
    expect(cartoesDaTomada(null).ventoinhas.rotulo).toBe('Desconhecido');
  });
});

describe('posicaoNoTermometro', () => {
  it('vai de 25 °C até 10 °C acima do limite de ligar', () => {
    expect(posicaoNoTermometro(25, 50)).toBe('0%');
    expect(posicaoNoTermometro(60, 50)).toBe('100%');
    expect(posicaoNoTermometro(42.5, 50)).toBe('50%');
  });

  it('fora da escala fica na ponta', () => {
    expect(posicaoNoTermometro(10, 50)).toBe('0%');
    expect(posicaoNoTermometro(90, 50)).toBe('100%');
  });
});

describe('porcentagemLigadaHoje', () => {
  it('é a parte do tempo com leitura em que ficaram ligadas', () => {
    expect(porcentagemLigadaHoje(ventilacao())).toBe(25);
  });

  it('sem leitura hoje não tem porcentagem', () => {
    expect(porcentagemLigadaHoje(ventilacao({ minutosComDadosHoje: 0 }))).toBeNull();
  });
});

describe('tomDoMaisPerto e valorDoMaisPerto', () => {
  it('passou do limite fica vermelho', () => {
    const perto = { alvo: alvo(), falta: 0 };
    expect(tomDoMaisPerto(perto)).toBe('error');
    expect(valorDoMaisPerto(perto)).toBe('Acima do limite');
  });

  it('até 3 °C fica amarelo; mais que isso, verde', () => {
    expect(tomDoMaisPerto({ alvo: alvo(), falta: 3 })).toBe('warning');
    expect(tomDoMaisPerto({ alvo: alvo(), falta: 3.5 })).toBe('success');
    expect(valorDoMaisPerto({ alvo: alvo(), falta: 3.5 })).toBe('Faltam 3,5 °C');
  });

  it('sem nenhum alvo fica neutro', () => {
    expect(tomDoMaisPerto(null)).toBe('neutral');
    expect(valorDoMaisPerto(null)).toBe('—');
  });
});

describe('rodapeDoControle', () => {
  it('diz o que o Home Assistant quer', () => {
    expect(rodapeDoControle(true)).toBe('o HA quer as ventoinhas ligadas');
    expect(rodapeDoControle(false)).toBe('o HA quer as ventoinhas desligadas');
    expect(rodapeDoControle(null)).toBeUndefined();
    expect(rodapeDoControle(undefined)).toBeUndefined();
  });
});

describe('rodapeDasVentoinhas', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('leitura velha avisa há quanto tempo não chega nada', () => {
    expect(rodapeDasVentoinhas(ventilacao({ desatualizado: true }), '2026-12-19')).toMatch(
      /^sem leitura do Home Assistant /,
    );
  });

  it('mudança de hoje mostra só a hora', () => {
    expect(rodapeDasVentoinhas(ventilacao({ desde: '2026-12-19T10:30:00' }), '2026-12-19')).toMatch(
      /^desde 10:30 \(.+\)$/,
    );
  });

  it('mudança de outro dia mostra a data', () => {
    expect(rodapeDasVentoinhas(ventilacao({ desde: '2026-12-18T22:05:00' }), '2026-12-19')).toMatch(
      /^desde 22:05 de 18\/12\/2026 \(.+\)$/,
    );
  });

  it('sem leitura ou sem mudança não tem rodapé', () => {
    expect(rodapeDasVentoinhas(null, '2026-12-19')).toBeUndefined();
    expect(rodapeDasVentoinhas(ventilacao(), '2026-12-19')).toBeUndefined();
  });
});
