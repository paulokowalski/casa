import type { Tone } from '../../styles/tokens';
import type { ArPeriodo, ArPonto, ArResumoDia, Esforco, NivelAlerta } from '../../types/arCondicionado';

export const ATUALIZAR_AGORA_MS = 60_000;
export const ATUALIZAR_HISTORICO_MS = 5 * 60_000;
export const DIAS_NO_GRAFICO = 30;

const ESFORCO: Record<Esforco, { rotulo: string; tom: Tone; percentual: number }> = {
  SEM_DADOS: { rotulo: 'Sem dados', tom: 'neutral', percentual: 0 },
  DESLIGADO: { rotulo: 'Desligado', tom: 'neutral', percentual: 0 },
  BAIXO: { rotulo: 'Baixo', tom: 'success', percentual: 25 },
  MEDIO: { rotulo: 'Médio', tom: 'warning', percentual: 60 },
  MAXIMO: { rotulo: 'Máximo', tom: 'error', percentual: 100 },
};

export const esforcoDoCompressor = (e: Esforco) => ESFORCO[e];

const TOM_DO_ALERTA: Record<NivelAlerta, Tone> = { CRITICO: 'error', ATENCAO: 'warning', AVISO: 'info' };

export const tomDoAlerta = (n: NivelAlerta) => TOM_DO_ALERTA[n];

const MODOS: Record<string, string> = {
  cool: 'Resfriando',
  heat: 'Aquecendo',
  dry: 'Desumidificando',
  fan_only: 'Só ventilador',
  auto: 'Automático',
  heat_cool: 'Automático',
  off: 'Desligado',
};

// mesmos limites que a casa-api aceita no comando
export const temperaturaAjustada = (atual: number | null, passo: number) =>
  Math.min(30, Math.max(16, (atual ?? 24) + passo));

/** Último comando de temperatura enviado: vale enquanto a leitura (de) não muda. */
export interface TemperaturaPendente {
  de: number | null;
  valor: number;
}

export const proximaTemperatura = (ajustado: number | null, pendente: TemperaturaPendente | null, passo: number) =>
  temperaturaAjustada(pendente && pendente.de === ajustado ? pendente.valor : ajustado, passo);

export const modoDaSelecao = (modo: string) =>
  modo === 'heat_cool' ? 'auto' : MODOS_DO_COMANDO.includes(modo) ? modo : '';

/** Modos que a tela oferece no comando (off é o botão Desligar). */
export const MODOS_DO_COMANDO = ['cool', 'dry', 'fan_only', 'heat', 'auto'];

export const modoLegivel = (modo: string) => MODOS[modo] ?? 'Sem conexão';

function porDia(dias: ArResumoDia[], valor: (d: ArResumoDia) => number | null): Record<string, string | number>[] {
  const porData = new Map<string, Record<string, string | number>>();
  for (const d of dias) {
    const v = valor(d);
    if (v === null) continue;
    const linha = porData.get(d.data) ?? { data: d.data, dia: d.data.slice(8, 10) + '/' + d.data.slice(5, 7) };
    linha[d.aparelho] = v;
    porData.set(d.data, linha);
  }
  return [...porData.values()].sort((a, b) => String(a.data).localeCompare(String(b.data)));
}

export const horasPorDia = (dias: ArResumoDia[]) => porDia(dias, (d) => Math.round(d.minutosLigado / 6) / 10);

export const kwhPorDia = (dias: ArResumoDia[]) => porDia(dias, (d) => d.kwh);

export const custoEmReais = (kwh: number | null, tarifa: number) =>
  kwh === null ? null : Math.round(kwh * tarifa * 100) / 100;

export const watts = (w: number | null) => (w === null ? '—' : Math.round(w).toLocaleString('pt-BR') + ' W');

const doisDigitos = (n: number) => String(n).padStart(2, '0');

function minutoAnterior(iso: string): string {
  const total = (Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16)) + 1439) % 1440;
  return doisDigitos(Math.floor(total / 60)) + ':' + doisDigitos(total % 60);
}

export const faixasNoMaximo = (periodos: ArPeriodo[]) =>
  periodos.map((p) => ({ de: p.inicio.slice(11, 16), ate: minutoAnterior(p.fim) }));

export const opacidadeDaHora = (percentual: number | null) =>
  percentual === null ? 0 : Math.round((0.08 + (0.92 * percentual) / 100) * 100) / 100;

const WATT_MINUTOS_POR_KWH = 60_000;
const arredondar = (v: number, casas: number) => Math.round(v * 10 ** casas) / 10 ** casas;
const comPotencia = (pontos: ArPonto[]) =>
  pontos.filter((p): p is ArPonto & { potencia: number } => p.potencia !== null);

export function estatisticasDePotencia(pontos: ArPonto[]): { pico: number | null; mediaLigado: number | null } {
  const medidos = comPotencia(pontos);
  const ligados = medidos.filter((p) => p.ligado === 1);
  return {
    pico: medidos.length === 0 ? null : Math.max(...medidos.map((p) => p.potencia)),
    mediaLigado: ligados.length === 0 ? null : Math.round(ligados.reduce((s, p) => s + p.potencia, 0) / ligados.length),
  };
}

export function consumoAcumulado(pontos: ArPonto[]): { horario: string; kwh: number }[] {
  let wattMinutos = 0;
  return comPotencia(pontos).map((p) => {
    wattMinutos += p.potencia;
    return { horario: p.horario, kwh: arredondar(wattMinutos / WATT_MINUTOS_POR_KWH, 3) };
  });
}

export function consumoPorHora(pontos: ArPonto[]): { hora: string; kwh: number | null }[] {
  const medidos = comPotencia(pontos);
  if (medidos.length === 0) return [];
  const soma: (number | null)[] = Array.from({ length: 24 }, () => null);
  for (const p of medidos) {
    const h = Number(p.horario.slice(0, 2));
    soma[h] = (soma[h] ?? 0) + p.potencia;
  }
  return soma.map((w, h) => ({
    hora: doisDigitos(h) + 'h',
    kwh: w === null ? null : arredondar(w / WATT_MINUTOS_POR_KWH, 3),
  }));
}

export interface ConsumoDoAparelho {
  aparelho: string;
  nome: string;
  kwh: number;
  reais: number;
  percentual: number;
}

export function resumoDoPeriodo(
  dias: ArResumoDia[],
  tarifa: number,
): { totalKwh: number | null; totalReais: number | null; mediaPorDia: number | null; aparelhos: ConsumoDoAparelho[] } {
  const medidos = dias.filter((d): d is ArResumoDia & { kwh: number } => d.kwh !== null);
  if (medidos.length === 0) return { totalKwh: null, totalReais: null, mediaPorDia: null, aparelhos: [] };
  const porAparelho = new Map<string, { nome: string; kwh: number }>();
  for (const d of medidos) {
    const a = porAparelho.get(d.aparelho) ?? { nome: d.nome, kwh: 0 };
    a.kwh += d.kwh;
    porAparelho.set(d.aparelho, a);
  }
  const total = arredondar(
    medidos.reduce((s, d) => s + d.kwh, 0),
    2,
  );
  const aparelhos = [...porAparelho].map(([aparelho, a]) => ({
    aparelho,
    nome: a.nome,
    kwh: arredondar(a.kwh, 2),
    reais: custoEmReais(a.kwh, tarifa) ?? 0,
    percentual: total === 0 ? 0 : Math.round((a.kwh / total) * 100),
  }));
  return {
    totalKwh: total,
    totalReais: custoEmReais(total, tarifa),
    mediaPorDia: arredondar(total / new Set(medidos.map((d) => d.data)).size, 2),
    aparelhos: aparelhos.sort((x, y) => y.kwh - x.kwh),
  };
}

export function diaVizinho(iso: string, delta: number): string {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + delta);
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

export function reguaDoEsforco(etiqueta: number | null, referencia: number | null): string {
  if (referencia === null) return 'pela temperatura (sem potência de referência)';
  return `100% = ${watts(referencia)}, ${referencia === etiqueta ? 'da etiqueta' : 'do histórico de 30 dias'}`;
}
