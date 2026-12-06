import type { Faixa } from './servidor';

// ---- internet da casa (timers casa-monitor-internet e casa-monitor-velocidade) ----

export interface PingAlvo {
  id: 'roteador' | 'modem' | 'provedor' | 'cloudflare' | 'google' | 'cloudflare6' | string;
  nome: string;
  alvo: string;
  perdaPct: number;
  minMs: number | null;
  mediaMs: number | null;
  maxMs: number | null;
  jitterMs: number | null;
}

export interface DnsServidor {
  id: string;
  nome: string;
  servidor: string;
  ok: boolean;
  tempoMs: number | null;
}

export interface TesteVelocidade {
  testadoEm: string;
  ok: boolean;
  downloadMbps: number | null;
  uploadMbps: number | null;
  latenciaMs: number | null;
  jitterMs: number | null;
  /** latência durante o download: bem acima da sem carga = bufferbloat */
  latenciaCargaMs: number | null;
  bytes: number | null;
  erro: string | null;
}

export interface InternetAgora {
  lidoEm: string;
  desatualizado: boolean;
  online: boolean;
  interface: {
    nome: string;
    gateway: string | null;
    ipLocal: string | null;
    velocidadeMbps: number | null;
    duplex: string | null;
    estado: string | null;
    ipv6Global: boolean;
    recebidos: number | null;
    enviados: number | null;
    erros: number;
    descartados: number;
  } | null;
  ping: PingAlvo[];
  dns: DnsServidor[];
  publico: {
    ip: string | null;
    ipv6: string | null;
    provedor: string | null;
    asn: number | null;
    cidade: string | null;
    regiao: string | null;
    pais: string | null;
    servidorCloudflare: string | null;
    verificadoEm: string | null;
    erro: string | null;
  } | null;
  pihole: {
    ok: boolean;
    erro?: string;
    bloqueio?: string;
    consultas24h?: number;
    bloqueadas24h?: number;
    bloqueadasPct?: number;
    doCache24h?: number;
    encaminhadas24h?: number;
    consultasPorSegundo?: number;
    clientesAtivos?: number;
    dominiosNaLista?: number;
    upstreams?: { nome: string; ip: string; porta: number; consultas: number; tempoMs: number | null }[];
  } | null;
  /** último teste de velocidade */
  velocidade: TesteVelocidade | null;
}

export interface ResumoInternet {
  amostras: number;
  minutosOffline: number;
  ping: Faixa;
  jitterMedio: number | null;
  perdaMedia: number | null;
  minutosComPerda: number;
  roteadorMedio: number | null;
  modemMedio: number | null;
  googleMedio: number | null;
  dnsPiholeMedio: number | null;
  minutosDnsFalhando: number;
  dnsCloudflareMedio: number | null;
  ipsPublicos: number;
  testes: number;
  download: Faixa;
  upload: Faixa;
}

export interface PontoInternet {
  horario: string;
  roteadorMs: number | null;
  modemMs: number | null;
  cloudflareMs: number | null;
  cloudflareMaxMs: number | null;
  googleMs: number | null;
  jitterMs: number | null;
  perdaPct: number | null;
  offlinePct: number;
  dnsPiholeMs: number | null;
  dnsCloudflareMs: number | null;
  dnsGoogleMs: number | null;
}

export interface InternetDia {
  data: string;
  resumo: ResumoInternet;
  serie: PontoInternet[];
  testes: TesteVelocidade[];
}
