import type { AlertaAgenda, ItemAgenda, TipoItemAgenda } from '../../types/agenda';
import { chartPalette, palette, tinta } from '../../styles/tokens';
import { MONTHS_PT, dateToISO, formatCurrency } from '../../utils/format';
import { chavesDe } from '../../utils/chaves';

export const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Cor do texto sobre as cores dos tipos. */
export const SOBRE_COR = tinta;

export const COR_TIPO: Record<TipoItemAgenda, string> = {
  COMPROMISSO: palette.brand[500],
  CONTA: palette.warning[500],
  FATURA: palette.error[500],
  CONSULTA: palette.info[500],
  VACINA: palette.success[500],
  MESVERSARIO: chartPalette[6],
  GOOGLE: chartPalette[2],
  FERIADO: chartPalette[7],
  CUIDADO: chartPalette[8],
};

export const ROTULO_TIPO: Record<TipoItemAgenda, string> = {
  COMPROMISSO: 'Compromisso',
  CONTA: 'Conta',
  FATURA: 'Fatura',
  CONSULTA: 'Consulta',
  VACINA: 'Vacina',
  MESVERSARIO: 'Mêsversário',
  GOOGLE: 'Google Agenda',
  FERIADO: 'Feriado',
  CUIDADO: 'Cuidado do carro',
};

export const ehExterno = (link: string) => /^https?:\/\//.test(link);

export const ROTULO_ALERTA: Record<AlertaAgenda, string> = {
  NENHUM: 'Sem alerta',
  NA_HORA: 'Na hora',
  UMA_HORA_ANTES: '1 hora antes',
  NO_DIA: 'No dia, às 8h (1 h antes se for antes das 9h)',
  NA_VESPERA: 'Na véspera, às 19h',
};

export function grade(ano: number, mes: number): string[] {
  const inicio = new Date(ano, mes, 1 - new Date(ano, mes, 1).getDay());
  return Array.from({ length: 42 }, (_, i) =>
    dateToISO(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)),
  );
}

export const hora = (h: string | null | undefined) => (h ? h.slice(0, 5) : null);

export function dataLonga(d: string): string {
  const [a, m, dia] = d.split('-').map(Number);
  const texto = new Date(a, m - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function diaMes(d: string): string {
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
}

/** Os dias (aaaa-mm-dd) de um período, de `de` até `ate`, inclusive. */
export function diasDoPeriodo(de: string, ate: string): string[] {
  const [a, m, d] = de.split('-').map(Number);
  return Array.from({ length: Math.max(0, diasEntre(de, ate)) + 1 }, (_, i) => dateToISO(new Date(a, m - 1, d + i)));
}

export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = de.split('-').map(Number);
  const [a2, m2, d2] = ate.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

export function quando(dias: number): string {
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}

export type Visao = 'mes' | 'semana' | 'programacao';
export const VISOES: readonly Visao[] = ['mes', 'semana', 'programacao'];
export const ROTULO_VISAO: Record<Visao, string> = { mes: 'Mês', semana: 'Semana', programacao: 'Programação' };
/** Quantos dias a programação mostra de cada vez. */
export const DIAS_PROGRAMACAO = 30;
/** O compromisso só tem hora de início: na semana, cada um ocupa este tempo. */
export const DURACAO_MIN = 60;

const MESES_CURTOS = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function somarDias(d: string, n: number): string {
  const [a, m, dia] = d.split('-').map(Number);
  return dateToISO(new Date(a, m - 1, dia + n));
}

/** O domingo da semana do dia. */
export function inicioDaSemana(d: string): string {
  const [a, m, dia] = d.split('-').map(Number);
  return somarDias(d, -new Date(a, m - 1, dia).getDay());
}

/** Os dias que a visão mostra a partir do dia de referência. */
export function diasDaVisao(visao: Visao, ref: string): string[] {
  const [a, m] = ref.split('-').map(Number);
  if (visao === 'mes') return grade(a, m - 1);
  const de = visao === 'semana' ? inicioDaSemana(ref) : ref;
  return diasDoPeriodo(de, somarDias(de, (visao === 'semana' ? 7 : DIAS_PROGRAMACAO) - 1));
}

/** Avança (ou volta, com delta negativo) um mês, uma semana ou uma página da programação. */
export function andar(visao: Visao, ref: string, delta: number): string {
  if (visao === 'semana') return somarDias(ref, 7 * delta);
  if (visao === 'programacao') return somarDias(ref, DIAS_PROGRAMACAO * delta);
  const [a, m] = ref.split('-').map(Number);
  return dateToISO(new Date(a, m - 1 + delta, 1));
}

/** "Dezembro de 2026"; na semana, "6 – 12 de dez. de 2026" (com o mês e o ano dos dois lados quando viram). */
export function tituloDaVisao(visao: Visao, ref: string): string {
  if (visao !== 'semana') return maiuscula(`${MONTHS_PT[Number(ref.slice(5, 7)) - 1]} de ${ref.slice(0, 4)}`);
  const de = inicioDaSemana(ref);
  const ate = somarDias(de, 6);
  const parte = (d: string, comMes: boolean, comAno: boolean) =>
    `${Number(d.slice(8))}${comMes ? ` de ${MESES_CURTOS[Number(d.slice(5, 7)) - 1]}` : ''}${comAno ? ` de ${d.slice(0, 4)}` : ''}`;
  const mesmoAno = de.slice(0, 4) === ate.slice(0, 4);
  const mesmoMes = mesmoAno && de.slice(5, 7) === ate.slice(5, 7);
  return `${parte(de, !mesmoMes, !mesmoAno)} – ${parte(ate, true, true)}`;
}

/** Os itens de cada dia mostrado; quem dura vários dias aparece em todos eles. */
export function itensPorDia(itens: readonly ItemAgenda[], dias: readonly string[]): Map<string, ItemAgenda[]> {
  const m = new Map<string, ItemAgenda[]>();
  if (dias.length === 0) return m;
  const primeiro = dias[0];
  const ultimo = dias[dias.length - 1];
  for (const i of itens) {
    const de = i.data < primeiro ? primeiro : i.data;
    const fim = i.dataFim ?? i.data;
    const ate = fim > ultimo ? ultimo : fim;
    if (de > ate) continue;
    for (const d of diasDoPeriodo(de, ate)) m.set(d, [...(m.get(d) ?? []), i]);
  }
  for (const [d, lista] of m) m.set(d, ordenarDoDia(lista));
  return m;
}

/** Primeiro o que é do dia todo, depois pela hora. */
export function ordenarDoDia(itens: readonly ItemAgenda[]): ItemAgenda[] {
  return [...itens].sort((a, b) => {
    const ha = hora(a.hora);
    const hb = hora(b.hora);
    if (!ha || !hb) return (ha ? 1 : 0) - (hb ? 1 : 0);
    return ha.localeCompare(hb);
  });
}

export const minutosDoDia = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

export interface Bloco {
  item: ItemAgenda;
  /** minutos desde a meia-noite */
  inicio: number;
  coluna: number;
  colunas: number;
}

/** Posição de cada item com hora na grade da semana; os que se encontram no horário dividem a largura. */
export function blocosDoDia(itens: readonly ItemAgenda[]): Bloco[] {
  const comHora = itens
    .filter((i) => hora(i.hora))
    .map((i) => ({ item: i, inicio: minutosDoDia(i.hora as string), coluna: 0, colunas: 1 }))
    .sort((a, b) => a.inicio - b.inicio);
  let grupo: Bloco[] = [];
  let fins: number[] = [];
  let fimDoGrupo = -1;
  const fecharGrupo = () => {
    for (const b of grupo) b.colunas = fins.length;
    grupo = [];
    fins = [];
  };
  for (const b of comHora) {
    if (b.inicio >= fimDoGrupo) fecharGrupo();
    const livre = fins.findIndex((f) => f <= b.inicio);
    b.coluna = livre === -1 ? fins.length : livre;
    fins[b.coluna] = b.inicio + DURACAO_MIN;
    fimDoGrupo = Math.max(fimDoGrupo, b.inicio + DURACAO_MIN);
    grupo.push(b);
  }
  fecharGrupo();
  return comHora;
}

/** Os dias da programação: os que têm algo marcado e sempre o dia de hoje, se estiver no período. */
export function programacao(
  porDia: ReadonlyMap<string, ItemAgenda[]>,
  dias: readonly string[],
  hoje: string,
): { data: string; itens: ItemAgenda[] }[] {
  return dias
    .filter((d) => (porDia.get(d)?.length ?? 0) > 0 || d === hoje)
    .map((d) => ({ data: d, itens: porDia.get(d) ?? [] }));
}

/** Onde entra a linha de "agora" na lista do dia (já ordenada): antes do primeiro item com hora depois de agora. */
export function posicaoDoAgora(itens: readonly ItemAgenda[], minutosAgora: number): number {
  const i = itens.findIndex((x) => {
    const h = hora(x.hora);
    return h !== null && minutosDoDia(h) > minutosAgora;
  });
  return i === -1 ? itens.length : i;
}

/** "hoje", "em 3 dias", "paga", "feito", "em andamento", "terminou ontem". */
export function situacao(i: ItemAgenda, hoje: string): string {
  if (i.concluido) return i.tipo === 'CONTA' || i.tipo === 'FATURA' ? 'paga' : 'feito';
  if (i.dataFim !== null && i.data <= hoje && hoje <= i.dataFim) return 'em andamento';
  if (i.dataFim !== null && i.dataFim < hoje) return `terminou ${quando(diasEntre(hoje, i.dataFim))}`;
  return quando(diasEntre(hoje, i.data));
}

/** "01/07 a 12/07 (12 dias)" para quem dura vários dias; nulo para um dia só. */
export function periodoDoItem(i: ItemAgenda): string | null {
  return i.dataFim ? `${diaMes(i.data)} a ${diaMes(i.dataFim)} (${diasEntre(i.data, i.dataFim) + 1} dias)` : null;
}

/** Itens da própria agenda que não se repetem podem ser marcados como feitos. */
export const podeMarcar = (i: ItemAgenda) => i.compromissoId !== null && (!i.repeticao || i.repeticao === 'NAO');

const ROTULO_REPETICAO = { SEMANAL: 'toda semana', MENSAL: 'todo mês', ANUAL: 'todo ano' } as const;

/** Linha de baixo do cartão: o período, a hora ou "Dia todo", e o valor e o local quando houver. */
export function resumoDoItem(i: ItemAgenda): string {
  return [periodoDoItem(i) ?? hora(i.hora) ?? 'Dia todo', i.valor !== null ? formatCurrency(i.valor) : null, i.local]
    .filter(Boolean)
    .join(' · ');
}

/** As linhas dos detalhes de um item: quando, o que é, observação, alerta e repetição. */
export function linhasDoDetalhe(i: ItemAgenda): string[] {
  const h = hora(i.hora);
  return [
    periodoDoItem(i) ?? `${dataLonga(i.data)} · ${h ?? 'dia todo'}`,
    [ROTULO_TIPO[i.tipo], i.valor !== null ? formatCurrency(i.valor) : null, i.local].filter(Boolean).join(' · '),
    i.detalhe,
    i.alerta && i.alerta !== 'NENHUM' ? `Alerta: ${ROTULO_ALERTA[i.alerta].toLowerCase()}` : null,
    i.repeticao && i.repeticao !== 'NAO'
      ? `Repete ${ROTULO_REPETICAO[i.repeticao]}${i.repetirAte ? ` até ${diaMes(i.repetirAte)}/${i.repetirAte.slice(0, 4)}` : ''}`
      : null,
  ].filter((l): l is string => !!l);
}

/** O que cabe no quadradinho do dia: se não cabe tudo, a última linha vira o "+N mais". */
export function visiveisNoDia(itens: readonly ItemAgenda[], cabem: number): { mostra: ItemAgenda[]; mais: number } {
  const mostra = itens.length > cabem ? itens.slice(0, Math.max(0, cabem - 1)) : [...itens];
  return { mostra, mais: itens.length - mostra.length };
}

/** Os tipos que aparecem nos dias mostrados, na ordem da legenda. */
export function tiposPresentes(porDia: ReadonlyMap<string, readonly ItemAgenda[]>): TipoItemAgenda[] {
  const presentes = new Set([...porDia.values()].flatMap((l) => l.map((i) => i.tipo)));
  return chavesDe(COR_TIPO).filter((t) => presentes.has(t));
}

/** A visão pedida no endereço; sem ela (ou inválida), programação no celular e mês no computador. */
export function visaoInicial(daUrl: string | null, celular: boolean): Visao {
  return VISOES.find((v) => v === daUrl) ?? (celular ? 'programacao' : 'mes');
}

/** A lista com um item marcado (ou desmarcado) como feito, sem mudar os outros. */
export function comConcluido(itens: readonly ItemAgenda[], chave: string, feito: boolean): ItemAgenda[] {
  return itens.map((i) => (i.chave === chave ? { ...i, concluido: feito } : i));
}
