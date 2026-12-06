import type { Tone } from '../../../styles/tokens';
import type { PingAlvo } from '../../../types/servidor';

/** Dias de testes de velocidade mostrados no gráfico e na tabela. */
export const DIAS_DE_VELOCIDADE = 30;

export const grade4 = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const grade3 = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const doisPorLinha = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const coluna = { display: 'flex', flexDirection: 'column', gap: 1 } as const;

// ---- limites (ms e %) ----

/** Ping: até o roteador/modem é rede local (passa de 10 ms = Wi-Fi/cabo ruim); até a internet, 80 ms já pesa. */
export function tomPing(p: PingAlvo | undefined): Tone {
  if (!p || p.mediaMs === null) return 'error';
  const local = p.id === 'roteador' || p.id === 'modem';
  if (p.perdaPct >= 10) return 'error';
  if (p.perdaPct > 0) return 'warning';
  if (p.mediaMs > (local ? 10 : 80)) return 'warning';
  return 'success';
}

export function tomDns(ok: boolean, tempo: number | null): Tone {
  if (!ok) return 'error';
  if ((tempo ?? 0) > 300) return 'warning';
  return 'success';
}

export function mbps(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: v < 10 ? 1 : 0 })} Mbit/s`;
}

export const numeroBR = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : v.toLocaleString('pt-BR');
export const msEixo = (v: number) => `${v}ms`;
export const pctEixo = (v: number) => `${v}%`;
export const mbpsEixo = (v: number) => `${v}`;
