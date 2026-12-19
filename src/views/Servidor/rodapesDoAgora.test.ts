import { describe, expect, it } from 'vitest';
import type { ServidorAgora, ServidorDisco } from '../../types/servidor';
import { bytes, graus, ms, numero, pct } from './formatos';
import {
  maiorPressao,
  mediaDaNpu,
  rodapeDaCarga,
  rodapeDaCpu,
  rodapeDaLatencia,
  rodapeDaMemoria,
  rodapeDaNpu,
  rodapeDaPressao,
  rodapeDaTemperatura,
  rodapeDoLimite,
  valorDaLatencia,
  valorDoLimite,
} from './rodapesDoAgora';

const disco = (nome: string, temperatura: number | null) => ({ nome, temperatura }) as ServidorDisco;

const agora = (campos: Partial<ServidorAgora> = {}): ServidorAgora =>
  ({
    cpu: {
      usoPct: 30,
      iowaitPct: 2,
      nucleos: [
        { nucleo: 0, usoPct: 10, mhz: 1800 },
        { nucleo: 1, usoPct: 20, mhz: 2400 },
      ],
    },
    carga: { min1: 1.5, min5: 1.2, min15: 0.9, processos: 210 },
    memoria: { total: 8e9, usada: 4e9, pct: 50, swapTotal: 0, swapUsada: 0, swapPct: 0 },
    temperaturas: [{ sensor: 'soc', celsius: 55 }],
    temperaturaMax: 55,
    discos: [disco('sda', 38), disco('sdb', 44), disco('sdc', null)],
    pressao: { cpu: 1, memoria: 4, memoriaTotal: 0, io: 2, ioTotal: 0 },
    clusters: [],
    cpuLimitePct: 100,
    discosAtividade: [
      { disco: 'sda', ocupacaoPct: 12, latenciaMs: 3 },
      { disco: 'sdb', ocupacaoPct: 40, latenciaMs: 5 },
    ],
    discoLatenciaMs: 4,
    redeErros: 0,
    ...campos,
  }) as ServidorAgora;

describe('maiorPressao', () => {
  it('acha o recurso com mais espera', () => {
    expect(maiorPressao(agora().pressao)).toEqual({ valor: 4, recurso: 'memória' });
  });

  it('ignora os recursos sem leitura', () => {
    expect(maiorPressao({ cpu: null, memoria: null, memoriaTotal: null, io: 0.5, ioTotal: null })).toEqual({
      valor: 0.5,
      recurso: 'disco (I/O)',
    });
  });

  it('sem leitura nenhuma fica sem valor', () => {
    expect(maiorPressao(undefined)).toEqual({ valor: null, recurso: '' });
    expect(maiorPressao({ cpu: null, memoria: null, memoriaTotal: null, io: null, ioTotal: null })).toEqual({
      valor: null,
      recurso: '',
    });
  });
});

describe('rodapeDaCpu', () => {
  it('mostra núcleos, a faixa de frequência e o iowait', () => {
    expect(rodapeDaCpu(agora())).toBe(`2 núcleos · 1.800–2.400 MHz · iowait ${pct(2)}`);
  });

  it('frequência igual em todos mostra um valor só', () => {
    const cpu = { usoPct: 1, iowaitPct: 0, nucleos: [{ nucleo: 0, usoPct: 1, mhz: 2400 }] };
    expect(rodapeDaCpu(agora({ cpu }))).toBe(`1 núcleos · 2.400 MHz · iowait ${pct(0)}`);
  });

  it('sem frequência lida não fala dela', () => {
    const cpu = { usoPct: 1, iowaitPct: 0, nucleos: [{ nucleo: 0, usoPct: 1, mhz: null }] };
    expect(rodapeDaCpu(agora({ cpu }))).toBe(`1 núcleos · iowait ${pct(0)}`);
  });
});

describe('rodapeDaMemoria e rodapeDaCarga', () => {
  it('memória usada, total e swap', () => {
    expect(rodapeDaMemoria(agora())).toBe(`${bytes(4e9)} de ${bytes(8e9)} · swap ${pct(0)}`);
  });

  it('carga de 5 e 15 minutos e processos', () => {
    expect(rodapeDaCarga(agora())).toBe(`5 min ${numero(1.2)} · 15 min ${numero(0.9)} · 210 processos`);
  });
});

describe('rodapeDaTemperatura', () => {
  it('mostra o SoC e o disco mais quente', () => {
    expect(rodapeDaTemperatura(agora())).toBe(`SoC ${graus(55)} · discos até ${graus(44)}`);
  });

  it('sem sensor do SoC fala do maior sensor', () => {
    expect(rodapeDaTemperatura(agora({ temperaturas: [{ sensor: 'gpu', celsius: 50 }] }))).toBe(
      `maior sensor · discos até ${graus(44)}`,
    );
  });

  it('sem disco com temperatura não fala dos discos', () => {
    expect(rodapeDaTemperatura(agora({ discos: [disco('sda', null)] }))).toBe(`SoC ${graus(55)}`);
  });
});

describe('rodapeDaPressao', () => {
  it('mostra a espera de cada recurso', () => {
    expect(rodapeDaPressao(agora())).toBe(`CPU ${pct(1)} · mem ${pct(4)} · I/O ${pct(2)}`);
  });
});

describe('limite da CPU', () => {
  it('sem redução, a frequência está liberada', () => {
    expect(rodapeDoLimite(agora())).toBe('frequência máxima liberada (sem redução por calor)');
    expect(valorDoLimite(agora())).toBe(pct(100, 0));
  });

  it('lista os grupos de núcleos segurados por calor', () => {
    const clusters = [
      { nome: 'a', nucleos: [0, 1], atualMhz: 1000, maxMhz: 2400, limiteMhz: 1800, limitePct: 75 },
      { nome: 'b', nucleos: [2], atualMhz: 1000, maxMhz: 2400, limiteMhz: 2400, limitePct: 100 },
    ];
    expect(rodapeDoLimite(agora({ clusters }))).toBe('segurada por calor: CPU 0,1 até 1800 MHz');
  });

  it('sem leitura do limite mostra traço', () => {
    expect(valorDoLimite(agora({ cpuLimitePct: null }))).toBe('—');
  });
});

describe('latência dos discos', () => {
  it('mostra o disco mais ocupado', () => {
    expect(rodapeDaLatencia(agora())).toBe(`mais ocupado: sdb ${pct(40, 0)}`);
    expect(valorDaLatencia(agora())).toBe(ms(4));
  });

  it('avisa dos erros de rede', () => {
    expect(rodapeDaLatencia(agora({ redeErros: 3 }))).toBe(`mais ocupado: sdb ${pct(40, 0)} · 3 erro(s) de rede`);
  });

  it('sem atividade nos discos não há rodapé', () => {
    expect(rodapeDaLatencia(agora({ discosAtividade: [] }))).toBeUndefined();
  });

  it('sem latência o disco está ocioso', () => {
    expect(valorDaLatencia(agora({ discoLatenciaMs: null }))).toBe('ocioso');
  });
});

describe('NPU', () => {
  it('a média é dos núcleos lidos', () => {
    expect(mediaDaNpu([10, 20, 60])).toBe(30);
  });

  it('sem leitura não há média', () => {
    expect(mediaDaNpu(undefined)).toBeNull();
    expect(mediaDaNpu([])).toBeNull();
  });

  it('o rodapé mostra cada núcleo ou avisa que não leu', () => {
    expect(rodapeDaNpu([10, 0, 5])).toBe('NPU por núcleo: 10% / 0% / 5%');
    expect(rodapeDaNpu([])).toBe('NPU sem leitura');
    expect(rodapeDaNpu(undefined)).toBe('NPU sem leitura');
  });
});
