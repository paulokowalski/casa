import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServidorHost, UnidadeHost } from '../../../types/servidor';
import { dataHora } from '../formatos';
import {
  dicaDasImagens,
  metodoDoSsh,
  nomeUnidade,
  subtituloDosServicos,
  textoDoReinicio,
  tomDaUnidade,
  tomDasImagens,
  tomDoKernel,
  tomDosPacotes,
  valorDaTarefa,
  valorDasImagens,
  valorDoServico,
  valorDosPacotes,
} from './textosDoSistema';

type Atualizacoes = ServidorHost['atualizacoes'];

function unidade(campos: Partial<UnidadeHost> = {}): UnidadeHost {
  return {
    unidade: 'casa-backup.service',
    instalado: true,
    estado: 'active',
    subestado: 'running',
    resultado: 'success',
    ok: true,
    timerAtivo: null,
    ultimaExecucao: null,
    proximaExecucao: null,
    reinicios: 0,
    ...campos,
  };
}

function atualizacoes(campos: Partial<Atualizacoes> = {}): Atualizacoes {
  return {
    reinicioNecessario: false,
    reinicioPor: [],
    pacotesPendentes: 0,
    pacotesSeguranca: 0,
    pacotes: [],
    ...campos,
  };
}

describe('nomeUnidade', () => {
  it('tira o .service do fim', () => {
    expect(nomeUnidade(unidade())).toBe('casa-backup');
    expect(nomeUnidade(unidade({ unidade: 'casa.timer' }))).toBe('casa.timer');
  });
});

describe('tomDaUnidade', () => {
  it('falha ou timer parado é vermelho; reinício é amarelo; o resto verde', () => {
    expect(tomDaUnidade(unidade({ ok: false }))).toBe('error');
    expect(tomDaUnidade(unidade({ timerAtivo: false }))).toBe('error');
    expect(tomDaUnidade(unidade({ reinicios: 2 }))).toBe('warning');
    expect(tomDaUnidade(unidade())).toBe('success');
  });
});

describe('valorDaTarefa', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('timer parado e falha têm aviso próprio', () => {
    expect(valorDaTarefa(unidade({ timerAtivo: false }))).toBe('timer parado');
    expect(valorDaTarefa(unidade({ timerAtivo: true, ok: false, resultado: 'exit-code' }))).toBe('falhou (exit-code)');
  });

  it('tarefa em dia mostra a última e a próxima execução', () => {
    expect(
      valorDaTarefa(
        unidade({ timerAtivo: true, ultimaExecucao: '2026-12-19T11:00:00Z', proximaExecucao: '2026-12-19T13:00:00Z' }),
      ),
    ).toMatch(/ · próx\. /);
  });
});

describe('valorDoServico', () => {
  it('mostra se está rodando, os reinícios ou o estado', () => {
    expect(valorDoServico(unidade())).toBe('rodando');
    expect(valorDoServico(unidade({ reinicios: 3 }))).toBe('rodando · 3 reinício(s)');
    expect(valorDoServico(unidade({ ok: false, estado: 'failed' }))).toBe('failed');
  });
});

describe('subtituloDosServicos', () => {
  it('lista as unidades com falha ou diz que não há nenhuma', () => {
    expect(subtituloDosServicos(['a.service', 'b.service'])).toBe(
      'Unidades com falha no systemd: a.service, b.service',
    );
    expect(subtituloDosServicos([])).toBe('Nenhuma unidade com falha no systemd');
  });
});

describe('textoDoReinicio', () => {
  it('diz se precisa reiniciar e por quê', () => {
    expect(textoDoReinicio(atualizacoes())).toBe('não');
    expect(textoDoReinicio(atualizacoes({ reinicioNecessario: true }))).toBe('sim');
    expect(textoDoReinicio(atualizacoes({ reinicioNecessario: true, reinicioPor: ['linux', 'libc'] }))).toBe(
      'sim (linux, libc)',
    );
  });
});

describe('valorDosPacotes e tomDosPacotes', () => {
  it('pacote de segurança é vermelho e aparece entre parênteses', () => {
    const a = atualizacoes({ pacotesPendentes: 5, pacotesSeguranca: 2 });
    expect(valorDosPacotes(a)).toBe('5 (2 de segurança)');
    expect(tomDosPacotes(a)).toBe('error');
  });

  it('pendente sem segurança é informativo; nada pendente é verde', () => {
    expect(valorDosPacotes(atualizacoes({ pacotesPendentes: 3 }))).toBe('3');
    expect(tomDosPacotes(atualizacoes({ pacotesPendentes: 3 }))).toBe('info');
    expect(tomDosPacotes(atualizacoes())).toBe('success');
  });
});

describe('imagens Docker', () => {
  it('erro na verificação fica amarelo e explica', () => {
    const a = atualizacoes({ imagensErro: 'registro sem resposta', imagensVerificadasEm: null });
    expect(valorDasImagens(a)).toBe('não verificado');
    expect(tomDasImagens(a)).toBe('warning');
    expect(dicaDasImagens(a)).toBe('registro sem resposta. Ainda não verificadas');
  });

  it('verificada conta as desatualizadas', () => {
    const a = atualizacoes({ imagensDesatualizadas: ['nginx', 'redis'], imagensVerificadasEm: '2026-12-19T10:00:00Z' });
    expect(valorDasImagens(a)).toBe('2');
    expect(tomDasImagens(a)).toBe('info');
    expect(dicaDasImagens(a)).toBe(`Última verificação: ${dataHora('2026-12-19T10:00:00Z')}`);
  });

  it('verificada sem nenhuma desatualizada é verde; nunca verificada é neutra', () => {
    expect(
      tomDasImagens(atualizacoes({ imagensDesatualizadas: [], imagensVerificadasEm: '2026-12-19T10:00:00Z' })),
    ).toBe('success');
    expect(valorDasImagens(atualizacoes())).toBe('—');
    expect(tomDasImagens(atualizacoes())).toBe('neutral');
  });
});

describe('tomDoKernel', () => {
  it('zero é verde, até cinco amarelo e mais que isso vermelho', () => {
    expect(tomDoKernel(0)).toBe('success');
    expect(tomDoKernel(5)).toBe('warning');
    expect(tomDoKernel(6)).toBe('error');
  });
});

describe('metodoDoSsh', () => {
  it('chave pública vira chave; o resto fica como veio', () => {
    expect(metodoDoSsh('publickey')).toBe('chave');
    expect(metodoDoSsh('password')).toBe('password');
  });
});
