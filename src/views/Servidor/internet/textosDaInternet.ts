import type { Tone } from '../../../styles/tokens';
import type { InternetAgora, TesteVelocidade } from '../../../types/servidor-internet';
import { ms, pct, relativo } from '../formatos';

type Publico = NonNullable<InternetAgora['publico']>;
type PlacaDeRede = NonNullable<InternetAgora['interface']>;

const PERDA_TOTAL = 100;
const LINK_GIGABIT_MBPS = 1000;

function pingDe(i: InternetAgora, id: string) {
  return i.ping.find((p) => p.id === id);
}

export function perdaDoPing(i: InternetAgora): number {
  return Math.min(pingDe(i, 'cloudflare')?.perdaPct ?? PERDA_TOTAL, pingDe(i, 'google')?.perdaPct ?? PERDA_TOTAL);
}

export function rodapeDaInternet(i: InternetAgora | null): string | undefined {
  if (!i) return undefined;
  if (!i.online) return 'sem resposta da Cloudflare nem do Google';
  return `ping Cloudflare · jitter ${ms(pingDe(i, 'cloudflare')?.jitterMs)} · perda ${pct(perdaDoPing(i), 0)}`;
}

export function rodapeDaVelocidade(v: TesteVelocidade | null | undefined): string {
  if (!v) return 'roda a cada 4 horas';
  const comCarga = v.latenciaCargaMs !== null ? ` (com carga ${ms(v.latenciaCargaMs)})` : '';
  return `teste ${relativo(v.testadoEm)} · latência ${ms(v.latenciaMs)}${comCarga}`;
}

export function rodapeDoIpPublico(publico: Publico | null | undefined): string | undefined {
  if (!publico) return undefined;
  return [publico.provedor, publico.asn ? `AS${publico.asn}` : null, publico.cidade].filter(Boolean).join(' · ');
}

export function textoDaOperadora(publico: Publico | null): string {
  if (!publico?.provedor) return '—';
  return publico.asn ? `${publico.provedor} (AS${publico.asn})` : publico.provedor;
}

export function localDoIp(publico: Publico | null): string {
  return [publico?.cidade, publico?.regiao].filter(Boolean).join(', ') || '—';
}

export function textoDoLink(placa: PlacaDeRede): string {
  if (!placa.velocidadeMbps) return '—';
  return `${placa.velocidadeMbps.toLocaleString('pt-BR')} Mbit/s ${placa.duplex ?? ''}`.trim();
}

export function tomDoLink(placa: PlacaDeRede): Tone {
  if (placa.estado !== 'up') return 'error';
  return (placa.velocidadeMbps ?? 0) < LINK_GIGABIT_MBPS ? 'warning' : 'success';
}
