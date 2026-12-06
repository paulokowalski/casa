import type { Faixa } from './servidor';

// ---- status do host (timer casa-monitor-host) ----

/** Aparelho da tailnet; handshake e bytes são só do tráfego com este servidor. */
export interface AparelhoTailscale {
  id: string;
  nome: string;
  so: string;
  ip: string;
  dono: string | null;
  online: boolean;
  ultimoVisto: string | null;
  ultimoHandshake: string | null;
  recebidos: number;
  enviados: number;
  criado: string | null;
}

export type NivelEvento = 'info' | 'sucesso' | 'atencao' | 'erro';

export interface EventoServidor {
  quando: string;
  tipo: string;
  nivel: NivelEvento;
  mensagem: string;
}

export interface ResumoHost {
  amostras: number;
  minutosSemInternet: number;
  internetLatencia: Faixa;
  gatewayLatenciaMedia: number | null;
  minutosDnsFalhando: number;
  dnsTempoMedio: number | null;
  minutosTailscaleOffline: number;
  npu: Faixa;
  alertasMax: number;
  minutosComAlerta: number;
  servicosFalhosMax: number;
  minutosDiscoDesmontado: number;
  backupIdadeMaxHoras: number | null;
  containersReinicios: number | null;
  aptPendentes: number | null;
  reinicioNecessario: boolean | null;
  eventos: number;
  eventosErro: number;
}

export interface PontoHost {
  horario: string;
  internetMs: number | null;
  internetMaxMs: number | null;
  gatewayMs: number | null;
  dnsMs: number | null;
  semInternetPct: number;
  npu: number | null;
}

export interface RepositorioBackup {
  nome: string;
  montado: boolean | null;
  ultimoSnapshot: string | null;
  idadeSegundos: number | null;
  snapshots: number | null;
}

export interface UnidadeHost {
  unidade: string;
  instalado: boolean;
  estado: string;
  subestado: string;
  resultado: string;
  ok: boolean;
  timerAtivo: boolean | null;
  ultimaExecucao: string | null;
  proximaExecucao: string | null;
  reinicios: number;
}

export interface ServidorHost {
  versao: number;
  lidoEm: string;
  desatualizado: boolean;
  backup: {
    repositorios: RepositorioBackup[];
    ultimaExecucao: {
      inicio: string | null;
      fim: string | null;
      rodandoAgora: boolean;
      sucesso: boolean;
      falhas: number | null;
    };
    proximaExecucao: string | null;
  };
  servicos: UnidadeHost[];
  unidadesFalhas: string[];
  montagens: {
    discos: { ponto: string; montado: boolean; dispositivo: string | null; somenteLeitura: boolean | null }[];
    ultimaRemontagemAutomatica: string | null;
  };
  alertas: { alertados: string[]; pendentes: string[]; verificadoEm: string | null };
  kernel: { eventos24h: number; ultimos: string[] };
  atualizacoes: {
    reinicioNecessario: boolean;
    reinicioPor: string[];
    pacotesPendentes: number;
    pacotesSeguranca: number;
    pacotes: { pacote: string; versao: string; seguranca: boolean }[];
    /** Imagens em uso com versão nova no registro; ausente enquanto o host roda o script antigo */
    imagensDesatualizadas?: string[];
    /** Última verificação das imagens que deu certo (ISO) */
    imagensVerificadasEm?: string | null;
    /** Por que a última verificação das imagens falhou (registro sem resposta, limite de pulls...) */
    imagensErro?: string | null;
  };
  rede: {
    internet: { online: boolean; latenciaMs: number | null };
    gateway: { ip: string; latenciaMs: number | null };
    dns: { ok: boolean; tempoMs: number };
    tailscale: {
      estado: string;
      online: boolean;
      ip: string;
      usuario?: string | null;
      pares: number;
      paresOnline: number;
      aparelhos?: AparelhoTailscale[];
    } | null;
  };
  loginsSsh: { quando: string; usuario: string; origem: string; metodo: string }[];
  npu?: { nucleosPct: number[] };
  docker?: {
    containers: { nome: string; reinicios: number; iniciadoEm: string; oomKilled: boolean }[];
    espaco: { tipo: string; total: number; ativos: number; tamanho: number; recuperavel: number }[];
  };
  inodes?: { ponto: string; total: number; usados: number; pct: number }[];
}
