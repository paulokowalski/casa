import { formatCurrencyCurto } from '../../../utils/format';

export const fmt = formatCurrencyCurto;

export const pct = (v: number) => `${Math.round(v * 100)}%`;
