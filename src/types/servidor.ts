import type { ServidorDisco } from './servidor-discos';
import type { EventoServidor, PontoHost, ResumoHost } from './servidor-host';

export interface ServidorAgora {
  lidoEm: string;
  host: string;
  modelo: string | null;
  kernel: string | null;
  uptimeSegundos: number;
  cpu: { usoPct: number; iowaitPct: number; nucleos: { nucleo: number; usoPct: number; mhz: number | null }[] };
  carga: { min1: number; min5: number; min15: number; processos: number };
  memoria: { total: number; usada: number; pct: number; swapTotal: number; swapUsada: number; swapPct: number };
  temperaturas: { sensor: string; celsius: number }[];
  temperaturaMax: number | null;
  discos: ServidorDisco[];
  rede: { interfaceRede: string; recebidaBps: number; enviadaBps: number }[];
  discoIo: { leituraBps: number; escritaBps: number };
  /** % do tempo com tarefas esperando o recurso nos últimos 10 s (some: alguma; total/full: todas) */
  pressao: {
    cpu: number | null;
    memoria: number | null;
    memoriaTotal: number | null;
    io: number | null;
    ioTotal: number | null;
  };
  gpuPct: number | null;
  clusters: {
    nome: string;
    nucleos: number[];
    atualMhz: number | null;
    maxMhz: number | null;
    limiteMhz: number | null;
    limitePct: number | null;
  }[];
  /** abaixo de 100 o kernel está segurando a frequência (calor) */
  cpuLimitePct: number | null;
  discosAtividade: { disco: string; ocupacaoPct: number; latenciaMs: number | null }[];
  discoLatenciaMs: number | null;
  redeErros: number;
  discosForaDoAr: { nome: string; caminho: string }[];
  discosConferidos: boolean;
}

export interface Faixa {
  min: number | null;
  media: number | null;
  max: number | null;
}

export interface ServidorEstatisticas {
  amostras: number;
  cpu: Faixa;
  memoria: Faixa;
  temperatura: Faixa;
  carga: Faixa;
  swapMax: number | null;
  iowaitMedia: number | null;
  redeRecebidaBytes: number | null;
  redeEnviadaBytes: number | null;
  discoLidoBytes: number | null;
  discoEscritoBytes: number | null;
  discoTemperaturaMax: number | null;
  hdTemperaturaMax: number | null;
  pressaoCpu: Faixa | null;
  pressaoMemoria: Faixa | null;
  pressaoIo: Faixa | null;
  gpu: Faixa | null;
  cpuLimiteMin: number | null;
  minutosCpuLimitada: number | null;
  discoLatencia: Faixa | null;
  discoOcupacaoMax: number | null;
  redeErros: number | null;
}

export interface ServidorPonto {
  horario: string;
  cpu: number;
  cpuMax: number;
  memoria: number;
  swap: number;
  temperatura: number | null;
  temperaturaMax: number | null;
  carga: number;
  iowait: number;
  redeRecebidaBps: number;
  redeEnviadaBps: number;
  discoLeituraBps: number;
  discoEscritaBps: number;
  pressaoCpu: number | null;
  pressaoMemoria: number | null;
  pressaoIo: number | null;
  gpu: number | null;
  cpuLimite: number | null;
  discoLatenciaMs: number | null;
  discoLatenciaMaxMs: number | null;
  discoOcupacaoPct: number | null;
  redeErros: number | null;
}

export interface ServidorDia {
  data: string;
  resumo: ServidorEstatisticas;
  serie: ServidorPonto[];
  discos: ServidorDisco[];
  serieDiscos: { nome: string; pontos: { horario: string; temperatura: number | null }[] }[];
  resumoHost: ResumoHost | null;
  serieHost: PontoHost[];
  eventos: EventoServidor[];
}

export interface ServidorResumoDia {
  data: string;
  resumo: ServidorEstatisticas;
  host: ResumoHost | null;
}

export type * from './servidor-discos';
export type * from './servidor-host';
export type * from './servidor-internet';
export type * from './servidor-ventilacao';
export type * from './servidor-processos';
