import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InternetAgora, PingAlvo, TesteVelocidade } from '../../../types/servidor-internet';
import {
  localDoIp,
  perdaDoPing,
  rodapeDaInternet,
  rodapeDaVelocidade,
  rodapeDoIpPublico,
  textoDaOperadora,
  textoDoLink,
  tomDoLink,
} from './textosDaInternet';

type Publico = NonNullable<InternetAgora['publico']>;
type PlacaDeRede = NonNullable<InternetAgora['interface']>;

function ping(id: string, campos: Partial<PingAlvo> = {}): PingAlvo {
  return { id, nome: id, alvo: '1.1.1.1', perdaPct: 0, minMs: 5, mediaMs: 12, maxMs: 20, jitterMs: 2, ...campos };
}

function internet(campos: Partial<InternetAgora> = {}): InternetAgora {
  return {
    lidoEm: '2026-12-19T12:00:00Z',
    desatualizado: false,
    online: true,
    interface: null,
    ping: [ping('cloudflare', { perdaPct: 10 }), ping('google', { perdaPct: 0 })],
    dns: [],
    publico: null,
    pihole: null,
    velocidade: null,
    ...campos,
  };
}

function publico(campos: Partial<Publico> = {}): Publico {
  return {
    ip: '203.0.113.5',
    ipv6: null,
    provedor: 'Operadora',
    asn: 64500,
    cidade: 'Curitiba',
    regiao: 'Paraná',
    pais: 'BR',
    servidorCloudflare: 'GRU',
    verificadoEm: null,
    erro: null,
    ...campos,
  };
}

function placa(campos: Partial<PlacaDeRede> = {}): PlacaDeRede {
  return {
    nome: 'eth0',
    gateway: null,
    ipLocal: null,
    velocidadeMbps: 1000,
    duplex: 'full',
    estado: 'up',
    ipv6Global: false,
    recebidos: null,
    enviados: null,
    erros: 0,
    descartados: 0,
    ...campos,
  };
}

function teste(campos: Partial<TesteVelocidade> = {}): TesteVelocidade {
  return {
    testadoEm: '2026-12-19T11:00:00Z',
    ok: true,
    downloadMbps: 500,
    uploadMbps: 100,
    latenciaMs: 8,
    jitterMs: 1,
    latenciaCargaMs: null,
    bytes: null,
    erro: null,
    ...campos,
  };
}

describe('perdaDoPing', () => {
  it('é a menor perda entre Cloudflare e Google', () => {
    expect(perdaDoPing(internet())).toBe(0);
  });

  it('sem nenhum dos dois conta como perda total', () => {
    expect(perdaDoPing(internet({ ping: [] }))).toBe(100);
  });
});

describe('rodapeDaInternet', () => {
  it('online mostra jitter e perda do ping', () => {
    expect(rodapeDaInternet(internet())).toBe('ping Cloudflare · jitter 2 ms · perda 0%');
  });

  it('fora do ar avisa que ninguém respondeu', () => {
    expect(rodapeDaInternet(internet({ online: false }))).toBe('sem resposta da Cloudflare nem do Google');
  });

  it('sem leitura não tem rodapé', () => {
    expect(rodapeDaInternet(null)).toBeUndefined();
  });
});

describe('rodapeDaVelocidade', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('mostra quando foi o teste e a latência', () => {
    expect(rodapeDaVelocidade(teste())).toMatch(/^teste .+ · latência 8 ms$/);
  });

  it('com latência sob carga mostra as duas', () => {
    expect(rodapeDaVelocidade(teste({ latenciaCargaMs: 40 }))).toMatch(/latência 8 ms \(com carga 40 ms\)$/);
  });

  it('sem teste diz de quanto em quanto tempo roda', () => {
    expect(rodapeDaVelocidade(null)).toBe('roda a cada 4 horas');
  });
});

describe('rodapeDoIpPublico', () => {
  it('junta operadora, AS e cidade', () => {
    expect(rodapeDoIpPublico(publico())).toBe('Operadora · AS64500 · Curitiba');
  });

  it('pula o que não veio', () => {
    expect(rodapeDoIpPublico(publico({ asn: null, cidade: null }))).toBe('Operadora');
  });

  it('sem leitura não tem rodapé', () => {
    expect(rodapeDoIpPublico(null)).toBeUndefined();
  });
});

describe('textoDaOperadora', () => {
  it('mostra a operadora com o AS', () => {
    expect(textoDaOperadora(publico())).toBe('Operadora (AS64500)');
  });

  it('sem AS mostra só o nome; sem operadora, um traço', () => {
    expect(textoDaOperadora(publico({ asn: null }))).toBe('Operadora');
    expect(textoDaOperadora(publico({ provedor: null }))).toBe('—');
    expect(textoDaOperadora(null)).toBe('—');
  });
});

describe('localDoIp', () => {
  it('junta cidade e estado', () => {
    expect(localDoIp(publico())).toBe('Curitiba, Paraná');
  });

  it('sem nenhum dos dois mostra um traço', () => {
    expect(localDoIp(publico({ cidade: null, regiao: null }))).toBe('—');
    expect(localDoIp(null)).toBe('—');
  });
});

describe('textoDoLink e tomDoLink', () => {
  it('link gigabit é verde e mostra a velocidade e o duplex', () => {
    expect(textoDoLink(placa())).toBe('1.000 Mbit/s full');
    expect(tomDoLink(placa())).toBe('success');
  });

  it('abaixo de 1000 Mbit/s fica amarelo', () => {
    expect(tomDoLink(placa({ velocidadeMbps: 100 }))).toBe('warning');
  });

  it('placa caída fica vermelha; sem velocidade mostra um traço', () => {
    expect(tomDoLink(placa({ estado: 'down' }))).toBe('error');
    expect(textoDoLink(placa({ velocidadeMbps: null }))).toBe('—');
  });

  it('sem duplex mostra só a velocidade', () => {
    expect(textoDoLink(placa({ duplex: null }))).toBe('1.000 Mbit/s');
  });
});
