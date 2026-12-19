import type { Tone } from '../../../styles/tokens';
import type { BloqueioPihole, ResumoPihole, ServidorDnsPihole } from '../../../types/pihole';
import { numeroBR, tempoRestante } from './rotulos';

const DNS_LENTO_MS = 300;

export function tomBloqueio(b: BloqueioPihole | undefined): Tone {
  if (!b) return 'neutral';
  if (b.estado === 'LIGADO') return 'success';
  if (b.estado === 'DESLIGADO') return 'warning';
  return 'error';
}

export function textoBloqueio(b: BloqueioPihole): string {
  if (b.estado === 'LIGADO') return 'ligado';
  if (b.estado === 'DESLIGADO') return b.segundosRestantes ? 'pausado' : 'desligado';
  if (b.estado === 'FALHOU') return 'falhou';
  return 'desconhecido';
}

export function rodapeDoBloqueio(r: ResumoPihole | null): string | undefined {
  if (!r) return undefined;
  const restante = r.bloqueio.segundosRestantes;
  if (restante) return `volta a bloquear em ${tempoRestante(restante)}`;
  return `${numeroBR(r.listaDeBloqueio.dominios)} domínios nas listas`;
}

export function mensagemDaAlteracao(ligar: boolean, segundos?: number): string {
  if (ligar) return 'Bloqueio ligado';
  return segundos ? `Bloqueio pausado por ${tempoRestante(segundos)}` : 'Bloqueio desligado até ligar de novo';
}

export const ordenado = (contagens: Record<string, number>): [string, number][] =>
  Object.entries(contagens).sort((a, b) => b[1] - a[1]);

export function tomDoServidorDns(servidor: Pick<ServidorDnsPihole, 'porta' | 'tempoMs'>): Tone | undefined {
  if (servidor.porta === null) return undefined;
  return (servidor.tempoMs ?? 0) > DNS_LENTO_MS ? 'warning' : 'success';
}
