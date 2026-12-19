import type { ServidorAgora } from '../../types/servidor';
import { bytes, graus, ms, numero, pct } from './formatos';

const LIMITE_LIBERADO_PCT = 99.5;

interface Pressao {
  valor: number | null;
  recurso: string;
}

export function maiorPressao(p: ServidorAgora['pressao'] | undefined): Pressao {
  if (!p) return { valor: null, recurso: '' };
  const itens: [string, number | null][] = [
    ['CPU', p.cpu],
    ['memória', p.memoria],
    ['disco (I/O)', p.io],
  ];
  return itens.reduce<Pressao>(
    (maior, [recurso, v]) => (v !== null && (maior.valor === null || v > maior.valor) ? { valor: v, recurso } : maior),
    { valor: null, recurso: '' },
  );
}

const mhzPt = (mhz: number) => mhz.toLocaleString('pt-BR');

function textoDaFrequencia(agora: ServidorAgora): string {
  const mhz = agora.cpu.nucleos.flatMap((n) => (n.mhz === null ? [] : [n.mhz]));
  if (mhz.length === 0) return '';
  const menor = Math.min(...mhz);
  const maior = Math.max(...mhz);
  return menor === maior ? ` · ${mhzPt(menor)} MHz` : ` · ${mhzPt(menor)}–${mhzPt(maior)} MHz`;
}

export const rodapeDaCpu = (agora: ServidorAgora) =>
  `${agora.cpu.nucleos.length} núcleos${textoDaFrequencia(agora)} · iowait ${pct(agora.cpu.iowaitPct)}`;

export const rodapeDaMemoria = (agora: ServidorAgora) =>
  `${bytes(agora.memoria.usada)} de ${bytes(agora.memoria.total)} · swap ${pct(agora.memoria.swapPct)}`;

export const rodapeDaCarga = (agora: ServidorAgora) =>
  `5 min ${numero(agora.carga.min5)} · 15 min ${numero(agora.carga.min15)} · ${agora.carga.processos} processos`;

export function rodapeDaTemperatura(agora: ServidorAgora): string {
  const soc = agora.temperaturas.find((t) => t.sensor === 'soc')?.celsius;
  const temperaturasDosDiscos = agora.discos.flatMap((d) => (d.temperatura === null ? [] : [d.temperatura]));
  const discos = temperaturasDosDiscos.length > 0 ? `discos até ${graus(Math.max(...temperaturasDosDiscos))}` : null;
  return [soc === undefined ? 'maior sensor' : `SoC ${graus(soc)}`, discos].filter(Boolean).join(' · ');
}

export const rodapeDaPressao = (agora: ServidorAgora) =>
  `CPU ${pct(agora.pressao.cpu)} · mem ${pct(agora.pressao.memoria)} · I/O ${pct(agora.pressao.io)}`;

export function rodapeDoLimite(agora: ServidorAgora): string {
  const limitados = agora.clusters.filter((c) => c.limitePct !== null && c.limitePct < LIMITE_LIBERADO_PCT);
  if (limitados.length === 0) return 'frequência máxima liberada (sem redução por calor)';
  return `segurada por calor: ${limitados.map((c) => `CPU ${c.nucleos.join(',')} até ${c.limiteMhz} MHz`).join(' · ')}`;
}

export const valorDoLimite = (agora: ServidorAgora) => (agora.cpuLimitePct === null ? '—' : pct(agora.cpuLimitePct, 0));

export function rodapeDaLatencia(agora: ServidorAgora): string | undefined {
  const maisOcupado = agora.discosAtividade.reduce<ServidorAgora['discosAtividade'][number] | null>(
    (maior, d) => (!maior || d.ocupacaoPct > maior.ocupacaoPct ? d : maior),
    null,
  );
  if (!maisOcupado) return undefined;
  const erros = agora.redeErros > 0 ? ` · ${agora.redeErros} erro(s) de rede` : '';
  return `mais ocupado: ${maisOcupado.disco} ${pct(maisOcupado.ocupacaoPct, 0)}${erros}`;
}

export const valorDaLatencia = (agora: ServidorAgora) =>
  agora.discoLatenciaMs === null ? 'ocioso' : ms(agora.discoLatenciaMs);

export const mediaDaNpu = (nucleos: number[] | undefined): number | null =>
  nucleos && nucleos.length > 0 ? nucleos.reduce((a, b) => a + b, 0) / nucleos.length : null;

export const rodapeDaNpu = (nucleos: number[] | undefined) =>
  nucleos && nucleos.length > 0 ? `NPU por núcleo: ${nucleos.map((n) => `${n}%`).join(' / ')}` : 'NPU sem leitura';
