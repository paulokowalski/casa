import { describe, expect, it } from 'vitest';
import { infoDosDiscos, lidoAgora, lidoPeloHost, subtituloDoServidor, tituloDoDia } from './textosDoServidor';

describe('subtituloDoServidor', () => {
  it('junta host, modelo e quanto tempo está ligado', () => {
    expect(subtituloDoServidor({ host: 'servidor-teste', modelo: 'Placa X', uptimeSegundos: 2 * 86400 })).toBe(
      'servidor-teste · Placa X · ligado há 2d 0h 0min',
    );
  });

  it('deixa de fora o modelo desconhecido', () => {
    expect(subtituloDoServidor({ host: 'servidor-teste', modelo: null, uptimeSegundos: 3600 })).toBe(
      'servidor-teste · ligado há 1h 0min',
    );
  });

  it('sem leitura mostra o que a tela acompanha', () => {
    expect(subtituloDoServidor(null)).toBe('CPU, memória, temperatura, discos e rede');
  });
});

describe('lidoAgora', () => {
  it('diz a hora da leitura e o kernel', () => {
    expect(lidoAgora({ lidoEm: '2026-12-19T10:20:30-03:00', kernel: '6.1.0' })).toBe(
      'Lido às 10:20:30 · atualiza a cada 15 s · kernel 6.1.0',
    );
  });

  it('sem kernel não fala dele', () => {
    expect(lidoAgora({ lidoEm: '2026-12-19T10:20:30-03:00', kernel: null })).toBe(
      'Lido às 10:20:30 · atualiza a cada 15 s',
    );
  });

  it('sem leitura só avisa de quanto em quanto tempo atualiza', () => {
    expect(lidoAgora(null)).toBe('Atualiza a cada 15 s');
  });
});

describe('lidoPeloHost', () => {
  it('diz a hora e o minuto da leitura do host', () => {
    expect(lidoPeloHost({ lidoEm: '2026-12-19T23:59:10-03:00' })).toBe(
      'Lido pelo host às 23:59 · atualiza a cada minuto',
    );
  });

  it('sem leitura só avisa de quanto em quanto tempo atualiza', () => {
    expect(lidoPeloHost(null)).toBe('Atualiza a cada minuto');
  });
});

describe('infoDosDiscos', () => {
  it('põe o resumo dos discos antes da leitura', () => {
    expect(infoDosDiscos('SMART: todos saudáveis', 'Atualiza a cada 15 s')).toBe(
      'SMART: todos saudáveis · Atualiza a cada 15 s',
    );
  });

  it('sem resumo fica só a leitura', () => {
    expect(infoDosDiscos(null, 'Atualiza a cada 15 s')).toBe('Atualiza a cada 15 s');
  });
});

describe('tituloDoDia', () => {
  it('é Hoje no dia de hoje', () => {
    expect(tituloDoDia('2026-12-19', '2026-12-19')).toBe('Hoje');
  });

  it('mostra a data de outro dia, mesmo virando o ano', () => {
    expect(tituloDoDia('2025-12-31', '2026-01-01')).toBe('Dia 31/12/2025');
  });
});
