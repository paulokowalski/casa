export const fmt = (v: number) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: v >= 100 ? 0 : 2,
  }).format(v);

export const pct = (v: number) => `${Math.round(v * 100)}%`;
