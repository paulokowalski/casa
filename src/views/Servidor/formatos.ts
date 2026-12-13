import type { Tone } from '../../styles/tokens';
import { dateToISO } from '../../utils/format';
import type { ServidorDisco } from '../../types/servidor';

const UNIDADES = ['B', 'KB', 'MB', 'GB', 'TB'];

/** Bytes em base 1024 (como o df -h): 1536 → "1,5 KB". */
export function bytes(valor: number | null | undefined, casas = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  let v = Math.abs(valor);
  let i = 0;
  while (v >= 1024 && i < UNIDADES.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: i === 0 ? 0 : casas })} ${UNIDADES[i]}`;
}

export const taxa = (bps: number | null | undefined) => (bps === null || bps === undefined ? '—' : `${bytes(bps)}/s`);

export function pct(valor: number | null | undefined, casas = 1): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  return `${valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
}

export function graus(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  return `${valor.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`;
}

export function numero(valor: number | null | undefined, casas = 2): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/** 156239 → "1d 19h 23min". */
export function duracao(segundos: number): string {
  const d = Math.floor(segundos / 86400);
  const h = Math.floor((segundos % 86400) / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}min`;
  if (h > 0) return `${h}h ${m}min`;
  return `${m}min`;
}

/** Limites de alerta: percentual de uso (CPU, memória, disco) e temperatura. */
export const LIMITES = {
  uso: { aviso: 80, critico: 90 },
  temperatura: { aviso: 70, critico: 85 },
  /** HDs: os fabricantes recomendam ficar abaixo de ~50 °C; acima de 60 °C a vida útil cai. */
  hd: { aviso: 50, critico: 60 },
  /** SSD/NVMe aguentam mais; o controlador começa a reduzir a velocidade perto de 80 °C. */
  ssd: { aviso: 70, critico: 80 },
} as const;

export function tomTemperaturaDisco(valor: number | null | undefined, tipo: string | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  const l = tipo === 'hdd' || !tipo ? LIMITES.hd : LIMITES.ssd;
  if (valor >= l.critico) return 'error';
  if (valor >= l.aviso) return 'warning';
  return 'success';
}

export function tomUso(valor: number | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  if (valor >= LIMITES.uso.critico) return 'error';
  if (valor >= LIMITES.uso.aviso) return 'warning';
  return 'success';
}

export function tomTemperatura(valor: number | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  if (valor >= LIMITES.temperatura.critico) return 'error';
  if (valor >= LIMITES.temperatura.aviso) return 'warning';
  return 'success';
}

/** Carga relativa ao número de núcleos: acima de 1 por núcleo há fila de processos. */
export function tomCarga(carga: number | null | undefined, nucleos: number): Tone {
  if (carga === null || carga === undefined || nucleos <= 0) return 'neutral';
  const porNucleo = carga / nucleos;
  if (porNucleo >= 1.5) return 'error';
  if (porNucleo >= 1) return 'warning';
  return 'success';
}

/** Mesma data "aaaa-mm-dd" no fuso local de `utils/format` (um nome só para as telas do servidor). */
export const isoLocal = dateToISO;

export function diasAtras(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoLocal(d);
}

/** 1380 → "23h"; 1395 → "23h 15min"; 45 → "45min". */
export function minutosLegivel(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/** Milissegundos: 0,8 ms / 12 ms / 1,2 s. */
export function ms(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  if (valor >= 1000) return `${(valor / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: valor < 10 ? 1 : 0 })} ms`;
}

/** Pressão (PSI some, % do tempo com tarefa esperando): até 10% é normal; acima de 25% há disputa séria. */
export function tomPressao(valor: number | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  if (valor >= 25) return 'error';
  if (valor >= 10) return 'warning';
  return 'success';
}

/** Latência média por operação de disco: HDs USB passam de 20 ms sob carga; acima de 100 ms algo está errado. */
export function tomLatencia(valor: number | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  if (valor >= 100) return 'error';
  if (valor >= 30) return 'warning';
  return 'success';
}

/** Limite de frequência da CPU (% do máximo): abaixo de 100 o kernel está segurando por calor. */
export function tomLimiteCpu(valor: number | null | undefined): Tone {
  if (valor === null || valor === undefined) return 'neutral';
  if (valor < 70) return 'error';
  if (valor < 99.5) return 'warning';
  return 'success';
}

/** Idade de um backup: até 26 h ok (roda 1x por dia), até 28 h atenção, depois atrasado. */
export function tomIdadeBackup(segundos: number | null | undefined): Tone {
  if (segundos === null || segundos === undefined) return 'error';
  const h = segundos / 3600;
  if (h > 28) return 'error';
  if (h > 26) return 'warning';
  return 'success';
}

/** "há 5 min", "há 3 h", "há 2 dias" (ou "em 3 h" para datas futuras). */
export function relativo(iso: string | null | undefined, agora = Date.now()): string {
  if (!iso) return '—';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '—';
  const seg = Math.round((t - agora) / 1000);
  const abs = Math.abs(seg);
  let txt: string;
  if (abs < 60) txt = 'menos de 1 min';
  else if (abs < 3600) txt = `${Math.round(abs / 60)} min`;
  else if (abs < 86400 * 2) txt = `${Math.round(abs / 3600)} h`;
  else txt = `${Math.round(abs / 86400)} dias`;
  if (abs < 60) return seg >= 0 ? 'em instantes' : 'agora';
  return seg >= 0 ? `em ${txt}` : `há ${txt}`;
}

export { formatDateTimeBR as dataHora } from '../../utils/format';

/** Resumo da saúde pelo SMART: "1 crítico · 2 em atenção", "todos saudáveis"; nulo se nenhum disco informa SMART. */
export function resumoSaudeDiscos(discos: ServidorDisco[]): string | null {
  const comSmart = discos.filter((d) => d.saude);
  if (comSmart.length === 0) return null;
  const criticos = comSmart.filter((d) => d.saude?.situacao === 'critica').length;
  const atencao = comSmart.filter((d) => d.saude?.situacao === 'atencao').length;
  if (!criticos && !atencao) return 'todos saudáveis';
  return [criticos ? `${criticos} crítico${criticos > 1 ? 's' : ''}` : null, atencao ? `${atencao} em atenção` : null]
    .filter(Boolean)
    .join(' · ');
}
