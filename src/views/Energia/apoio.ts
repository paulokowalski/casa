import { ANO_INICIAL_ENERGIA } from '../../contexts/EnergiaContext';
import { MONTHS_PT, MONTHS_SHORT_PT, formatNumber } from '../../utils/format';

/** Dia aberto de início: hoje, quando a tela está no mês de hoje; em outro mês, nenhum. */
export function diaPadrao(ano: string, mes: string, hoje: Date): number | null {
  return Number(ano) === hoje.getFullYear() && Number(mes) === hoje.getMonth() + 1 ? hoje.getDate() : null;
}

/** Anos do filtro: do primeiro com painéis até o ano que vem. */
export const anosDoFiltro = (anoAtual: number) =>
  Array.from({ length: anoAtual - ANO_INICIAL_ENERGIA + 2 }, (_, i) => String(ANO_INICIAL_ENERGIA + i));

/** Mês `delta` meses antes (negativo) ou depois do mês do filtro, virando o ano quando precisa. */
export function mesVizinho(ano: string, mes: string, delta: number): { ano: string; mes: string } {
  const novo = Number(ano) * 12 + Number(mes) - 1 + delta;
  return { ano: String(Math.floor(novo / 12)), mes: String((novo % 12) + 1).padStart(2, '0') };
}

/** Se as setas de mês anterior e próximo mês ficam desligadas (nos limites da lista de anos). */
export function limitesDoFiltro(ano: string, mes: string, anos: string[]) {
  const indice = Number(ano) * 12 + Number(mes) - 1;
  return {
    primeiro: indice <= ANO_INICIAL_ENERGIA * 12,
    ultimo: indice >= Number(anos[anos.length - 1]) * 12 + 11,
  };
}

/** Até 5 anos no comparativo, os mais recentes, sem passar do primeiro ano com painéis. */
export function anosDoComparativo(anoAtual: number, maximo: number): number[] {
  const primeiro = Math.max(ANO_INICIAL_ENERGIA, anoAtual - maximo + 1);
  return Array.from({ length: anoAtual - primeiro + 1 }, (_, i) => primeiro + i);
}

export interface AnoDoComparativo {
  ano: number;
  porMes: number[];
  total: number;
}

export type PontoDoComparativo = { idx: number; mes: string } & Record<string, number | string | null>;

export const chaveDoAno = (ano: number) => `a${ano}`;

export type ResultadoDoAno = { ano: number; porMes: number[] | null };

const LISTA_EM_PORTUGUES = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

export const avisoDosAnosQueFalharam = (resultados: ResultadoDoAno[]): string | null => {
  const anosQueFalharam = resultados.filter((r) => r.porMes === null).map((r) => String(r.ano));
  if (anosQueFalharam.length === 0) return null;
  return `Não foi possível carregar a geração de ${LISTA_EM_PORTUGUES.format(anosQueFalharam)}.`;
};

/** Anos que chegaram com alguma geração, com o total do ano; ano que falhou (null) ou zerado fica de fora. */
export const anosComGeracao = (resultados: ResultadoDoAno[]): AnoDoComparativo[] =>
  resultados
    .filter((r): r is { ano: number; porMes: number[] } => r.porMes !== null && r.porMes.some((v) => v > 0))
    .map((r) => ({ ...r, total: r.porMes.reduce((a, v) => a + v, 0) }));

/** Um ponto por mês, uma chave por ano; mês sem geração fica null (a linha não cai a zero). */
export const pontosDoComparativo = (anos: AnoDoComparativo[]): PontoDoComparativo[] =>
  MONTHS_SHORT_PT.map((mes, idx) => {
    const ponto: PontoDoComparativo = { idx, mes };
    anos.forEach((a) => {
      ponto[chaveDoAno(a.ano)] = a.porMes[idx] > 0 ? a.porMes[idx] : null;
    });
    return ponto;
  });

/** Variação (%) do mês contra o mesmo mês do ano anterior; null sem o ano anterior ou sem geração nele. */
export function variacaoNoAnoAnterior(anos: AnoDoComparativo[], a: AnoDoComparativo, idx: number): number | null {
  const anterior = anos.find((b) => b.ano === a.ano - 1)?.porMes[idx] ?? 0;
  return anterior > 0 ? ((a.porMes[idx] - anterior) / anterior) * 100 : null;
}

export function descricaoDoComparativo(anos: AnoDoComparativo[]): string {
  return `Geração por mês comparada entre ${anos.map((a) => a.ano).join(', ')}. ${anos
    .map((a) => `${a.ano}: ${formatNumber(a.total, 0)} kWh no ano`)
    .join('; ')}.`;
}

/** Potência: "850 W" abaixo de 1 kW, "3,2 kW" a partir dele. */
export const kw = (w: number) => (Math.round(w) >= 1000 ? `${formatNumber(w / 1000)} kW` : `${Math.round(w)} W`);

/** Minutos como "7h05". */
export const duracao = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;

export const emAndamento = (ano: string, mes: string, hoje: Date): boolean => diaPadrao(ano, mes, hoje) !== null;

export function rodapeDoMes(ano: string, mes: string, diasComGeracao: number, hoje: Date): string {
  const dias = `${diasComGeracao} ${diasComGeracao === 1 ? 'dia' : 'dias'} com geração`;
  return emAndamento(ano, mes, hoje) ? `até hoje, dia ${hoje.getDate()} · ${dias}` : dias;
}

export function tituloDoDia(ano: string, mes: string, dia: number, hoje: Date): string {
  const titulo = `Dia ${dia} de ${MONTHS_PT[Number(mes) - 1]} de ${ano}`;
  return diaPadrao(ano, mes, hoje) === dia ? `${titulo} · em andamento` : titulo;
}
