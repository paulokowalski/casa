import type { ProcessoServidor } from '../../types/servidor';
import { bytes } from './formatos';

export type Coluna =
  'pid' | 'usuario' | 'cpuPct' | 'memoriaPct' | 'memoriaBytes' | 'tempoCpuSegundos' | 'estado' | 'container' | 'nome';

export interface Ordem {
  coluna: Coluna;
  desc: boolean;
}

export const LINHAS_INICIAIS = 60;

export const COLUNAS: { id: Coluna; rotulo: string; numerica?: boolean; soComputador?: boolean }[] = [
  { id: 'pid', rotulo: 'PID', numerica: true, soComputador: true },
  { id: 'usuario', rotulo: 'Usuário', soComputador: true },
  { id: 'cpuPct', rotulo: 'CPU%', numerica: true },
  { id: 'memoriaPct', rotulo: 'MEM%', numerica: true },
  { id: 'memoriaBytes', rotulo: 'RES', numerica: true, soComputador: true },
  { id: 'tempoCpuSegundos', rotulo: 'Tempo', numerica: true, soComputador: true },
  { id: 'estado', rotulo: 'S', soComputador: true },
  { id: 'container', rotulo: 'Container' },
  { id: 'nome', rotulo: 'Comando' },
];

const ESTADOS: Record<string, string> = {
  R: 'Rodando',
  S: 'Dormindo',
  D: 'Esperando disco',
  Z: 'Zumbi',
  T: 'Parado',
  t: 'Parado (depuração)',
  I: 'Ocioso',
  X: 'Encerrado',
};

const COLUNAS_DE_TEXTO: Coluna[] = ['nome', 'usuario', 'container'];
const CPU_ALTA_PCT = 50;
const CPU_MEDIA_PCT = 10;

export function tempoCpu(segundos: number): string {
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = Math.floor(segundos % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

export const estadoLegivel = (estado: string) => ESTADOS[estado] ?? estado;

function comparar(a: ProcessoServidor, b: ProcessoServidor, coluna: Coluna): number {
  const va = a[coluna];
  const vb = b[coluna];
  if (typeof va === 'number' && typeof vb === 'number') return va - vb;
  return String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR');
}

const temOTermo = (p: ProcessoServidor, termo: string) =>
  [p.nome, p.comando, p.usuario, p.container, String(p.pid)].some((v) => v?.toLowerCase().includes(termo));

export function processosVisiveis(
  processos: ProcessoServidor[],
  { filtro, mostrarKernel, ordem }: { filtro: string; mostrarKernel: boolean; ordem: Ordem },
): ProcessoServidor[] {
  const termo = filtro.trim().toLowerCase();
  const sentido = ordem.desc ? -1 : 1;
  return processos
    .filter((p) => mostrarKernel || !p.kernel)
    .filter((p) => !termo || temOTermo(p, termo))
    .sort((a, b) => sentido * comparar(a, b, ordem.coluna) || a.pid - b.pid);
}

export const proximaOrdem = (atual: Ordem, coluna: Coluna): Ordem => ({
  coluna,
  desc: atual.coluna === coluna ? !atual.desc : !COLUNAS_DE_TEXTO.includes(coluna),
});

export function infoDosProcessos(lidoEm: string | null, pausado: boolean): string {
  if (!lidoEm) return 'Atualiza a cada 2 s';
  return `Lido às ${lidoEm.slice(11, 19)} · ${pausado ? 'pausado' : 'atualiza a cada 2 s'}`;
}

export const percentualDe = (usado: number, total: number) => (total > 0 ? (100 * usado) / total : 0);

export const textoDoSwap = (usado: number, total: number) =>
  total > 0 ? `${bytes(usado)} / ${bytes(total)}` : 'sem swap';

export function corDaCpu(cpuPct: number): string | undefined {
  if (cpuPct >= CPU_ALTA_PCT) return 'error.main';
  if (cpuPct >= CPU_MEDIA_PCT) return 'warning.main';
  return undefined;
}
