import { previsaoDoMes, type GeracaoDia } from '../../lib/energia';
import type { RetornoSolar } from '../../types/geracaoSolar';
import {
  MONTHS_SHORT_PT,
  formatCurrencyCurto,
  maskCurrencyInput,
  parseCurrency,
  toCurrencyInput,
} from '../../utils/format';
import { emAndamento } from './apoio';

const SEM_TARIFA = 'Informe a tarifa no Início';
const SEM_CUSTO = 'Informe quanto o sistema custou';

const mesCurto = (mes: string | number) => MONTHS_SHORT_PT[Number(mes) - 1];

const mesFechado = (ano: string, mes: string, hoje: Date) => new Date(Number(ano), Number(mes), 1) <= hoje;

const porcentagem = (fracao: number) => `${Math.round(fracao * 100)}%`;

export function previsaoNaTela(dias: GeracaoDia[], ano: string, mes: string, hoje: Date): number | null {
  if (!emAndamento(ano, mes, hoje)) return null;
  const porDia = Object.fromEntries(dias.map((d) => [d.dia, d.geracao]));
  const diasNoMes = new Date(Number(ano), Number(mes), 0).getDate();
  return previsaoDoMes(porDia, diasNoMes, hoje.getDate()).previsao;
}

export function textoDaTarifa(tarifa: number | null): string {
  if (tarifa === null) return SEM_TARIFA;
  const valor = tarifa.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return `Estimativa pela tarifa de R$\u00a0${valor}/kWh`;
}

function comparacaoComOAnoPassado(kwh: number, passado: number | null, ano: string, mes: string): string | null {
  if (passado === null || passado <= 0) return null;
  const variacao = Math.round(((kwh - passado) / passado) * 100);
  const sinal = variacao < 0 ? '−' : '+';
  return `${sinal}${Math.abs(variacao)}% sobre ${mesCurto(mes)}/${Number(ano) - 1}`;
}

export function rodapeDaEconomiaDoMes(
  r: RetornoSolar,
  ano: string,
  mes: string,
  previsaoKwh: number | null,
  hoje: Date,
): string | undefined {
  if (r.tarifa === null) return SEM_TARIFA;
  const previsao = previsaoKwh === null ? null : `previsão: ${formatCurrencyCurto(previsaoKwh * r.tarifa)}`;
  const base = previsaoKwh ?? (mesFechado(ano, mes, hoje) ? r.kwhDoMes : null);
  const comparacao = base === null ? null : comparacaoComOAnoPassado(base, r.kwhDoMesNoAnoPassado, ano, mes);
  const partes = [previsao, comparacao].filter((p): p is string => p !== null);
  return partes.length ? partes.join(' · ') : undefined;
}

export function rodapeDesdeAInstalacao(r: RetornoSolar): string | undefined {
  if (!r.desde) return undefined;
  const [ano, mes] = r.desde.split('-');
  return `desde ${mesCurto(mes)}/${ano}`;
}

function quantoFalta(meses: number | null): string {
  if (meses === null) return 'ainda sem um mês completo para prever';
  return meses === 1 ? 'falta ~1 mês' : `faltam ~${meses} meses`;
}

export function cartaoDoRetorno(r: RetornoSolar): { valor: string; rodape: string } {
  if (r.custo === null) return { valor: '—', rodape: SEM_CUSTO };
  if (r.devolvido === null) return { valor: '—', rodape: SEM_TARIFA };
  if (r.mesesParaPagar === 0) return { valor: porcentagem(r.devolvido), rodape: 'o sistema já se pagou' };
  return { valor: porcentagem(r.devolvido), rodape: `devolvido · ${quantoFalta(r.mesesParaPagar)}` };
}

export function custoDigitado(texto: string): string {
  const custo = maskCurrencyInput(texto.replaceAll('-', ''));
  return parseCurrency(custo) === 0 ? '' : custo;
}

export function custoDoCampo(texto: string): number | null {
  return texto.trim() ? parseCurrency(texto) : null;
}

export function custoNoCampo(custo: number | null): string {
  return custo === null ? '' : toCurrencyInput(custo);
}
