import { describe, expect, it } from 'vitest';
import type { ServidorDisco, SituacaoDisco } from '../../types/servidor';
import { avisosDosDiscos, resumoDosDiscos, tomDoPicoDosDiscos } from './discosDoServidor';

const disco = (situacao: SituacaoDisco | null) =>
  ({ nome: 'd', saude: situacao ? { situacao } : null }) as unknown as ServidorDisco;
const leitura = (discos: ServidorDisco[], fora: string[] = [], discosConferidos = true) => ({
  discos,
  discosForaDoAr: fora.map((nome) => ({ nome, caminho: `/mnt/${nome}` })),
  discosConferidos,
});

describe('resumoDosDiscos', () => {
  it('é nulo antes da leitura e quando nenhum disco informa SMART', () => {
    expect(resumoDosDiscos(null)).toBeNull();
    expect(resumoDosDiscos(leitura([]))).toBeNull();
    expect(resumoDosDiscos(leitura([disco(null)]))).toBeNull();
  });

  it('diz que todos estão saudáveis, ignorando os sem SMART', () => {
    expect(resumoDosDiscos(leitura([disco('boa'), disco('boa'), disco(null)]))).toBe('SMART: todos saudáveis');
  });

  it('conta críticos (com plural) e em atenção', () => {
    expect(resumoDosDiscos(leitura([disco('critica'), disco('boa')]))).toBe('SMART: 1 crítico');
    expect(resumoDosDiscos(leitura([disco('critica'), disco('critica'), disco('atencao')]))).toBe(
      'SMART: 2 críticos · 1 em atenção',
    );
  });

  it('com disco fora do ar nunca diz que todos estão saudáveis', () => {
    expect(resumoDosDiscos(leitura([disco('boa')], ['hd']))).toBe('1 fora do ar');
    expect(resumoDosDiscos(leitura([disco('atencao')], ['hd', 'usb']))).toBe('2 fora do ar · SMART: 1 em atenção');
    expect(resumoDosDiscos(leitura([], ['hd']))).toBe('1 fora do ar');
  });

  it('sem conferir as montagens não diz que todos estão saudáveis', () => {
    expect(resumoDosDiscos(leitura([disco('boa')], [], false))).toBe('sem conferir os discos');
    expect(resumoDosDiscos(leitura([disco('critica')], [], false))).toBe('sem conferir os discos · SMART: 1 crítico');
  });
});

describe('avisosDosDiscos', () => {
  it('nada a avisar sem leitura ou com tudo no lugar', () => {
    expect(avisosDosDiscos(null, [])).toEqual([]);
    expect(avisosDosDiscos(leitura([disco('boa')]), [])).toEqual([]);
  });

  it('um aviso por disco fora do ar, com o ponto de montagem', () => {
    expect(avisosDosDiscos(leitura([], ['hd', 'usb']), [])).toEqual([
      { gravidade: 'error', texto: 'hd fora do ar: não está montado em /mnt/hd ou não responde.' },
      { gravidade: 'error', texto: 'usb fora do ar: não está montado em /mnt/usb ou não responde.' },
    ]);
  });

  it('sem as montagens do host avisa que a lista pode estar incompleta', () => {
    expect(avisosDosDiscos(leitura([], [], false), [])).toEqual([
      {
        gravidade: 'warning',
        texto:
          'Não deu para conferir os discos do host: a lista pode estar incompleta. Verifique: systemctl status casa-monitor-smart.timer',
      },
    ]);
  });

  it('disco enchendo em até 60 dias aparece mesmo sem a leitura ao vivo', () => {
    const previsoes = [
      { nome: 'Mídia', crescimentoPorDia: 1024 * 1024 * 1024, diasParaEncher: 45 },
      { nome: 'NVMe', crescimentoPorDia: 1, diasParaEncher: 900 },
    ];
    expect(avisosDosDiscos(null, previsoes)).toEqual([
      { gravidade: 'warning', texto: 'Mídia enche em cerca de 45 dias: cresce 1 GB por dia.' },
    ]);
  });

  it('sem conseguir calcular a previsão avisa e mantém o último aviso de disco enchendo', () => {
    const semCalcular = { gravidade: 'warning', texto: 'Não deu para calcular agora quando os discos enchem.' };
    const midia = { nome: 'Mídia', crescimentoPorDia: 1024 ** 3, diasParaEncher: 45 };
    expect(avisosDosDiscos(leitura([]), [], 'falhou')).toEqual([semCalcular]);
    expect(avisosDosDiscos(leitura([]), [midia], 'falhou')).toEqual([
      { gravidade: 'warning', texto: 'Mídia enche em cerca de 45 dias: cresce 1 GB por dia.' },
      semCalcular,
    ]);
  });
});

describe('tomDoPicoDosDiscos', () => {
  it('NVMe quente dentro do limite dele não fica vermelho', () => {
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 66, hdTemperaturaMax: 44 })).toBe('success');
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 66, hdTemperaturaMax: null })).toBe('success');
  });

  it('vale o pior entre o limite dos HDs e o dos outros discos', () => {
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 66, hdTemperaturaMax: 52 })).toBe('warning');
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 66, hdTemperaturaMax: 60 })).toBe('error');
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 72, hdTemperaturaMax: 44 })).toBe('warning');
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: 81, hdTemperaturaMax: 52 })).toBe('error');
  });

  it('sem leitura fica neutro', () => {
    expect(tomDoPicoDosDiscos({ discoTemperaturaMax: null, hdTemperaturaMax: null })).toBe('neutral');
  });
});
