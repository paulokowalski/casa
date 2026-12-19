import { describe, expect, it } from 'vitest';
import type { ResumoPihole } from '../../../types/pihole';
import {
  mensagemDaAlteracao,
  ordenado,
  rodapeDoBloqueio,
  textoBloqueio,
  tomBloqueio,
  tomDoServidorDns,
} from './bloqueioDoPihole';

describe('tomBloqueio e textoBloqueio', () => {
  it('ligado é verde e aparece como ligado', () => {
    expect(tomBloqueio({ estado: 'LIGADO', segundosRestantes: null })).toBe('success');
    expect(textoBloqueio({ estado: 'LIGADO', segundosRestantes: null })).toBe('ligado');
  });

  it('desligado é amarelo; com tempo para voltar aparece como pausado', () => {
    expect(tomBloqueio({ estado: 'DESLIGADO', segundosRestantes: 300 })).toBe('warning');
    expect(textoBloqueio({ estado: 'DESLIGADO', segundosRestantes: 300 })).toBe('pausado');
    expect(textoBloqueio({ estado: 'DESLIGADO', segundosRestantes: null })).toBe('desligado');
  });

  it('falha é vermelha', () => {
    expect(tomBloqueio({ estado: 'FALHOU', segundosRestantes: null })).toBe('error');
    expect(textoBloqueio({ estado: 'FALHOU', segundosRestantes: null })).toBe('falhou');
  });

  it('sem leitura é neutro', () => {
    expect(tomBloqueio(undefined)).toBe('neutral');
  });
});

describe('rodapeDoBloqueio', () => {
  const resumo = { listaDeBloqueio: { dominios: 123456, atualizadaEm: null } } as ResumoPihole;

  it('pausado diz quando volta a bloquear', () => {
    expect(rodapeDoBloqueio({ ...resumo, bloqueio: { estado: 'DESLIGADO', segundosRestantes: 300 } })).toBe(
      'volta a bloquear em 5 min',
    );
  });

  it('fora da pausa mostra quantos domínios estão nas listas', () => {
    expect(rodapeDoBloqueio({ ...resumo, bloqueio: { estado: 'LIGADO', segundosRestantes: null } })).toBe(
      `${(123456).toLocaleString('pt-BR')} domínios nas listas`,
    );
  });

  it('sem leitura não há rodapé', () => {
    expect(rodapeDoBloqueio(null)).toBeUndefined();
  });
});

describe('mensagemDaAlteracao', () => {
  it('ligar, pausar por um tempo ou desligar', () => {
    expect(mensagemDaAlteracao(true)).toBe('Bloqueio ligado');
    expect(mensagemDaAlteracao(false, 1800)).toBe('Bloqueio pausado por 30 min');
    expect(mensagemDaAlteracao(false)).toBe('Bloqueio desligado até ligar de novo');
  });
});

describe('ordenado', () => {
  it('ordena as contagens da maior para a menor', () => {
    expect(ordenado({ A: 2, AAAA: 10, HTTPS: 5 })).toEqual([
      ['AAAA', 10],
      ['HTTPS', 5],
      ['A', 2],
    ]);
  });

  it('sem contagens fica vazio', () => {
    expect(ordenado({})).toEqual([]);
  });
});

describe('tomDoServidorDns', () => {
  it('servidor lento acima de 300 ms fica amarelo e o rápido verde', () => {
    expect(tomDoServidorDns({ porta: 53, tempoMs: 301 })).toBe('warning');
    expect(tomDoServidorDns({ porta: 53, tempoMs: 300 })).toBe('success');
    expect(tomDoServidorDns({ porta: 53, tempoMs: null })).toBe('success');
  });

  it('sem porta (respondido pelo próprio Pi-hole) não tem tom', () => {
    expect(tomDoServidorDns({ porta: null, tempoMs: 500 })).toBeUndefined();
  });
});
