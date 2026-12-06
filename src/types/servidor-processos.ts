/** Um processo do host (aba Processos, estilo htop). */
export interface ProcessoServidor {
  pid: number;
  ppid: number;
  usuario: string;
  nome: string;
  /** Linha de comando com senhas e tokens mascarados; null nas threads do kernel. */
  comando: string | null;
  container: string | null;
  /** R rodando, S dormindo, D esperando disco, Z zumbi, T parado, I ocioso. */
  estado: string;
  /** 100 = um núcleo inteiro (como no htop). */
  cpuPct: number;
  memoriaPct: number;
  memoriaBytes: number;
  virtualBytes: number;
  prioridade: number;
  nice: number;
  threads: number;
  tempoCpuSegundos: number;
  kernel: boolean;
}

export interface ServidorProcessos {
  lidoEm: string;
  cpuPct: number;
  nucleosPct: number[];
  memoriaTotal: number;
  memoriaUsada: number;
  memoriaCache: number;
  swapTotal: number;
  swapUsada: number;
  carga: number[];
  uptimeSegundos: number;
  tarefas: number;
  threads: number;
  rodando: number;
  processos: ProcessoServidor[];
}
