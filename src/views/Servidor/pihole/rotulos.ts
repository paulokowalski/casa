import type { Tone } from '../../../styles/tokens';
import type { SituacaoLista } from '../../../types/pihole';

const SITUACOES: Record<string, string> = {
  GRAVITY: 'Bloqueada (lista)',
  REGEX: 'Bloqueada (regex)',
  DENYLIST: 'Bloqueada (manual)',
  GRAVITY_CNAME: 'Bloqueada (lista, CNAME)',
  REGEX_CNAME: 'Bloqueada (regex, CNAME)',
  DENYLIST_CNAME: 'Bloqueada (manual, CNAME)',
  EXTERNAL_BLOCKED_IP: 'Bloqueada pelo DNS de fora',
  EXTERNAL_BLOCKED_NULL: 'Bloqueada pelo DNS de fora',
  EXTERNAL_BLOCKED_NXRA: 'Bloqueada pelo DNS de fora',
  EXTERNAL_BLOCKED_EDE15: 'Bloqueada pelo DNS de fora',
  SPECIAL_DOMAIN: 'Bloqueada (domínio especial)',
  FORWARDED: 'Encaminhada',
  CACHE: 'Do cache',
  CACHE_STALE: 'Do cache (vencida)',
  RETRIED: 'Repetida',
  RETRIED_DNSSEC: 'Repetida (DNSSEC)',
  IN_PROGRESS: 'Em andamento',
  DBBUSY: 'Banco ocupado',
  UNKNOWN: 'Desconhecida',
};

export function rotuloSituacao(situacao: string | null): string {
  if (!situacao) return '—';
  return SITUACOES[situacao] ?? situacao;
}

export function tomSituacao(situacao: string | null, bloqueada: boolean): Tone {
  if (bloqueada) return 'error';
  if (situacao === 'CACHE' || situacao === 'CACHE_STALE') return 'success';
  if (situacao === 'FORWARDED') return 'info';
  return 'neutral';
}

/** Situações mais úteis para filtrar o registro. */
export const FILTRO_SITUACOES = [
  'GRAVITY',
  'REGEX',
  'DENYLIST',
  'FORWARDED',
  'CACHE',
  'CACHE_STALE',
  'SPECIAL_DOMAIN',
  'RETRIED',
] as const;

export const FILTRO_TIPOS = ['A', 'AAAA', 'HTTPS', 'SVCB', 'PTR', 'SRV', 'TXT', 'MX', 'NS', 'SOA', 'ANY'] as const;

export const SITUACAO_LISTA: Record<SituacaoLista, { rotulo: string; tom: Tone }> = {
  NUNCA_BAIXADA: { rotulo: 'ainda não baixada', tom: 'neutral' },
  ATUALIZADA: { rotulo: 'atualizada', tom: 'success' },
  SEM_MUDANCA: { rotulo: 'sem mudança', tom: 'success' },
  FALHOU_USANDO_COPIA: { rotulo: 'falhou (usa a cópia anterior)', tom: 'warning' },
  FALHOU: { rotulo: 'falhou', tom: 'error' },
};

export const PRIVACIDADE: Record<number, string> = {
  0: 'mostra tudo',
  1: 'esconde os domínios',
  2: 'esconde domínios e aparelhos',
  3: 'anônimo',
};

export const numeroBR = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? '—' : v.toLocaleString('pt-BR');

/** 45 → "menos de 1 min"; 300 → "5 min"; 5400 → "1h 30min". */
export function tempoRestante(segundos: number): string {
  if (segundos < 60) return 'menos de 1 min';
  const minutos = Math.ceil(segundos / 60);
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/** "14:05:09" no fuso do navegador. */
export function horaCompleta(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export const grade4 = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const grade3 = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const coluna = { display: 'flex', flexDirection: 'column', gap: 1 } as const;
