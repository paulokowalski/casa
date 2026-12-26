import type { Page } from '@playwright/test';
import type {
  InternetDia,
  ServidorAgora,
  ServidorDisco,
  ServidorHost,
  VentilacaoAgora,
  VentilacaoDia,
} from '../../src/types/servidor';

const minutosAtras = (minutos: number) => new Date(Date.now() - minutos * 60_000).toISOString();
const SEM_VALORES = { min: null, media: null, max: null };

const DISCO: ServidorDisco = {
  nome: 'Mídia teste',
  caminho: '/mnt/teste',
  total: 4_000_000_000_000,
  usado: 1_000_000_000_000,
  pct: 25,
  modelo: 'HD DE TESTE',
  tipo: 'hdd',
  temperatura: 41,
  estadoTemperatura: 'ativo',
  temperaturaMedia: null,
  temperaturaMax: null,
  saude: {
    situacao: 'boa',
    alertas: [],
    lidoEm: null,
    aprovado: true,
    horasLigado: 1000,
    vezesLigado: 10,
    temperaturaMinVida: null,
    temperaturaMaxVida: null,
    temperaturaLimite: null,
    temperaturaLimiteAbsoluto: null,
    vezesAcimaLimite: null,
    setoresRealocados: 0,
    setoresPendentes: 0,
    setoresIrrecuperaveis: 0,
    errosNaoCorrigidos: 0,
    errosComunicacao: 0,
    ciclosCabeca: null,
    nvme: null,
  },
};

export function servidorAgora(campos: Partial<ServidorAgora> = {}): ServidorAgora {
  return {
    lidoEm: '2026-12-26T10:00:00',
    host: 'servidor-teste',
    modelo: null,
    kernel: null,
    uptimeSegundos: 86_400,
    cpu: { usoPct: 10, iowaitPct: 0, nucleos: [{ nucleo: 0, usoPct: 10, mhz: 1800 }] },
    carga: { min1: 0.5, min5: 0.5, min15: 0.5, processos: 100 },
    memoria: { total: 1000, usada: 300, pct: 30, swapTotal: 0, swapUsada: 0, swapPct: 0 },
    temperaturas: [{ sensor: 'soc', celsius: 45 }],
    temperaturaMax: 45,
    discos: [DISCO],
    rede: [],
    discoIo: { leituraBps: 0, escritaBps: 0 },
    pressao: { cpu: 0, memoria: 0, memoriaTotal: 0, io: 0, ioTotal: 0 },
    gpuPct: 0,
    clusters: [],
    cpuLimitePct: 100,
    discosAtividade: [],
    discoLatenciaMs: 1,
    redeErros: 0,
    discosForaDoAr: [],
    discosConferidos: true,
    ...campos,
  };
}

export function servidorHost(campos: Partial<ServidorHost> = {}): ServidorHost {
  return {
    versao: 1,
    lidoEm: minutosAtras(1),
    desatualizado: false,
    backup: {
      repositorios: [{ nome: 'local', montado: true, ultimoSnapshot: null, idadeSegundos: 3600, snapshots: 3 }],
      ultimaExecucao: {
        inicio: minutosAtras(65),
        fim: minutosAtras(60),
        rodandoAgora: false,
        sucesso: true,
        falhas: 0,
      },
      proximaExecucao: null,
    },
    servicos: [],
    unidadesFalhas: [],
    montagens: { discos: [], ultimaRemontagemAutomatica: null },
    alertas: { alertados: [], pendentes: [], verificadoEm: minutosAtras(5) },
    kernel: { eventos24h: 0, ultimos: [] },
    atualizacoes: {
      reinicioNecessario: false,
      reinicioPor: [],
      pacotesPendentes: 0,
      pacotesSeguranca: 0,
      pacotes: [],
    },
    rede: {
      internet: { online: true, latenciaMs: 5 },
      gateway: { ip: '192.0.2.1', latenciaMs: 1 },
      dns: { ok: true, tempoMs: 1 },
      tailscale: null,
    },
    loginsSsh: [],
    ...campos,
  };
}

export function ventilacaoAgora(campos: Partial<VentilacaoAgora> = {}): VentilacaoAgora {
  return {
    recebidoEm: '2026-12-26T07:15:00',
    desatualizado: false,
    leitura: {
      tomada: 'on',
      precisa: true,
      automatica: true,
      soc: 48,
      hds: 41,
      nvme: 52,
      limiteSoc: { liga: 55, desliga: 50 },
      limiteHds: { liga: 55, desliga: 45 },
      limiteNvme: { liga: 60, desliga: 55 },
    },
    desde: null,
    minutosLigadaHoje: 30,
    minutosComDadosHoje: 120,
    ...campos,
  };
}

export const ventilacaoDoDia = (minutosLigada: number): VentilacaoDia => ({
  resumo: {
    data: '2026-12-26',
    minutosLigada,
    minutosComDados: 1440,
    vezesLigou: 1,
    maxSoc: 50,
    maxHds: 45,
    maxNvme: 55,
  },
  periodos: [],
  pontos: [{ horario: '10:00', ligada: 1, soc: 50, hds: 45, nvme: 55 }],
});

export const internetDoDia = (minutosOffline: number): InternetDia => ({
  data: '2026-12-26',
  resumo: {
    amostras: 1440,
    minutosOffline,
    minutosComPerda: 0,
    ping: SEM_VALORES,
    jitterMedio: null,
    perdaMedia: null,
    roteadorMedio: null,
    modemMedio: null,
    googleMedio: null,
    dnsPiholeMedio: null,
    dnsCloudflareMedio: null,
    minutosDnsFalhando: 0,
    testes: 0,
    download: SEM_VALORES,
    upload: SEM_VALORES,
    ipsPublicos: 1,
  },
  serie: [],
  testes: [],
});

interface Respostas {
  agora?: ServidorAgora;
  host?: ServidorHost;
  previsoes?: { nome: string; crescimentoPorDia: number; diasParaEncher: number }[];
}

export async function simularServidor(page: Page, { agora, host, previsoes }: Respostas = {}) {
  const respostas: Record<string, unknown> = {
    agora: agora ?? servidorAgora(),
    host: host ?? servidorHost(),
    eventos: [],
    'discos/previsao': previsoes ?? [],
  };
  for (const [caminho, json] of Object.entries(respostas)) {
    await page.route(new RegExp(`/v1/servidor/${caminho}(\\?|$)`), (route) => route.fulfill({ json }));
  }
}
