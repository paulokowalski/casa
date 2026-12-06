import { formatNumber } from '../../utils/format';

export const kwh = (v: number, casas = 1) => `${formatNumber(v, casas)} kWh`;
export const quatroCasas = (v: number) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
export const kw = (w: number) => (w >= 1000 ? `${formatNumber(w / 1000)} kW` : `${Math.round(w)} W`);
