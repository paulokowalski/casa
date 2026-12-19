const brlFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlNoCents = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export function formatCurrency(value: number, noCents = false): string {
  const v = Number.isFinite(value) ? value : 0;
  return noCents ? brlNoCents.format(v) : brlFormatter.format(v);
}

/** Moeda para texto corrido (avisos, dicas): sem centavos a partir de R$ 100 ("R$ 1.235", "R$ 12,50"). */
export function formatCurrencyCurto(v: number): string {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
}

export function formatPercent(fraction: number, decimals = 0): string {
  return `${(fraction * 100).toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}%`;
}

/** Variação em % com sinal e uma casa; arredonda antes do sinal para não sair "-0,0%". */
export function formatVariacao(pct: number): string {
  const v = Math.round(pct * 10) / 10 || 0;
  return `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')}%`;
}

export function formatNumber(value: number, maxDecimals = 1): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: maxDecimals });
}

export function formatDateBR(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : isoDate || '';
}

/** "2026-12-06" da data no fuso do navegador (sem passar por UTC). */
export function dateToISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function diasAtras(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateToISO(d);
}

export function todayISO(): string {
  return dateToISO(new Date());
}

/** "15/11, 14:05" no fuso do navegador; "—" quando não há data válida. */
export function formatDateTimeBR(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function maskCurrencyInput(raw: string): string {
  const negative = raw.trim().startsWith('-');
  const digits = raw.replace(/\D/g, '');
  if (!digits) return negative ? '-' : '';
  const formatted = (parseInt(digits, 10) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return negative ? `-${formatted}` : formatted;
}

export function parseCurrency(text: string): number {
  if (!text) return 0;
  const negative = text.trim().startsWith('-');
  const n = Number(text.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
  return negative ? -n : n;
}

export function toCurrencyInput(value: number): string {
  return (
    (value < 0 ? '-' : '') +
    Math.abs(value).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  );
}

export const MONTHS_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
export const MONTHS_SHORT_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function capitalize(text: string): string {
  return (text || '').toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase());
}

/** Texto para comparar em buscas: sem acento, minúsculo e sem espaços nas pontas. */
export const paraBusca = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
