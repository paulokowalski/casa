import { describe, expect, it } from 'vitest';
import type { ProcessoServidor } from '../../types/servidor';
import { bytes } from './formatos';
import {
  corDaCpu,
  estadoLegivel,
  infoDosProcessos,
  percentualDe,
  processosVisiveis,
  proximaOrdem,
  tempoCpu,
  textoDoSwap,
} from './processos';

const processo = (campos: Partial<ProcessoServidor> = {}) =>
  ({
    pid: 1,
    usuario: 'root',
    nome: 'nginx',
    comando: 'nginx -g daemon off;',
    container: null,
    estado: 'S',
    cpuPct: 1,
    memoriaPct: 1,
    memoriaBytes: 1000,
    tempoCpuSegundos: 10,
    kernel: false,
    ...campos,
  }) as ProcessoServidor;

describe('tempoCpu', () => {
  it('mostra horas, minutos e segundos como o htop', () => {
    expect(tempoCpu(3725.4)).toBe('1:02:05');
  });

  it('abaixo de uma hora mostra só minutos e segundos', () => {
    expect(tempoCpu(65)).toBe('1:05');
    expect(tempoCpu(0)).toBe('0:00');
  });
});

describe('estadoLegivel', () => {
  it('traduz o estado conhecido e mantém o desconhecido', () => {
    expect(estadoLegivel('D')).toBe('Esperando disco');
    expect(estadoLegivel('t')).toBe('Parado (depuração)');
    expect(estadoLegivel('W')).toBe('W');
  });
});

describe('processosVisiveis', () => {
  const lista = [
    processo({ pid: 3, nome: 'postgres', cpuPct: 5, container: 'banco' }),
    processo({ pid: 1, nome: 'kworker', cpuPct: 50, kernel: true, comando: null }),
    processo({ pid: 2, nome: 'node', cpuPct: 20, usuario: 'app' }),
    processo({ pid: 4, nome: 'sshd', cpuPct: 20 }),
  ];
  const base = { filtro: '', mostrarKernel: false, ordem: { coluna: 'cpuPct' as const, desc: true } };
  const pids = (p: ProcessoServidor[]) => p.map((x) => x.pid);

  it('esconde as threads do kernel e ordena, com empate pelo PID', () => {
    expect(pids(processosVisiveis(lista, base))).toEqual([2, 4, 3]);
  });

  it('mostra as threads do kernel quando pedido', () => {
    expect(pids(processosVisiveis(lista, { ...base, mostrarKernel: true }))).toEqual([1, 2, 4, 3]);
  });

  it('filtra por nome, usuário, container ou PID, sem ligar para maiúsculas', () => {
    expect(pids(processosVisiveis(lista, { ...base, filtro: ' POST ' }))).toEqual([3]);
    expect(pids(processosVisiveis(lista, { ...base, filtro: 'app' }))).toEqual([2]);
    expect(pids(processosVisiveis(lista, { ...base, filtro: 'banco' }))).toEqual([3]);
    expect(pids(processosVisiveis(lista, { ...base, filtro: '4' }))).toEqual([4]);
  });

  it('ordena texto em ordem alfabética crescente', () => {
    expect(pids(processosVisiveis(lista, { ...base, ordem: { coluna: 'nome', desc: false } }))).toEqual([2, 3, 4]);
  });

  it('não muda a lista recebida', () => {
    processosVisiveis(lista, base);
    expect(pids(lista)).toEqual([3, 1, 2, 4]);
  });
});

describe('proximaOrdem', () => {
  it('clicar na mesma coluna inverte o sentido', () => {
    expect(proximaOrdem({ coluna: 'cpuPct', desc: true }, 'cpuPct')).toEqual({ coluna: 'cpuPct', desc: false });
  });

  it('coluna nova de número começa do maior e de texto do começo do alfabeto', () => {
    expect(proximaOrdem({ coluna: 'nome', desc: false }, 'memoriaPct')).toEqual({ coluna: 'memoriaPct', desc: true });
    expect(proximaOrdem({ coluna: 'cpuPct', desc: true }, 'usuario')).toEqual({ coluna: 'usuario', desc: false });
    expect(proximaOrdem({ coluna: 'cpuPct', desc: true }, 'container')).toEqual({ coluna: 'container', desc: false });
  });
});

describe('infoDosProcessos', () => {
  it('mostra a hora da leitura e se está pausado', () => {
    expect(infoDosProcessos('2026-12-19T10:20:30-03:00', false)).toBe('Lido às 10:20:30 · atualiza a cada 2 s');
    expect(infoDosProcessos('2026-12-19T10:20:30-03:00', true)).toBe('Lido às 10:20:30 · pausado');
  });

  it('sem leitura só avisa de quanto em quanto tempo atualiza', () => {
    expect(infoDosProcessos(null, false)).toBe('Atualiza a cada 2 s');
  });
});

describe('percentualDe e textoDoSwap', () => {
  it('calcula o percentual usado e zero sem total', () => {
    expect(percentualDe(2, 8)).toBe(25);
    expect(percentualDe(2, 0)).toBe(0);
  });

  it('o swap mostra usado e total, ou que não há swap', () => {
    expect(textoDoSwap(1000, 4000)).toBe(`${bytes(1000)} / ${bytes(4000)}`);
    expect(textoDoSwap(0, 0)).toBe('sem swap');
  });
});

describe('corDaCpu', () => {
  it('fica vermelha a partir de 50%, amarela a partir de 10% e normal abaixo', () => {
    expect(corDaCpu(50)).toBe('error.main');
    expect(corDaCpu(10)).toBe('warning.main');
    expect(corDaCpu(9.9)).toBeUndefined();
  });
});
