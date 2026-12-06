// Leitura de números digitados nos formulários: vazio vira null e texto inválido vira NaN (o formulário mostra o erro).

/** Inteiro sem sinal; vazio = null; qualquer outra coisa = NaN (o formulário mostra o erro). */
export const inteiro = (t: string): number | null => {
  const v = t.trim();
  if (v === '') return null;
  return /^\d+$/.test(v) ? Number(v) : Number.NaN;
};

/**
 * Valor em reais no formato brasileiro ("1.500,50", "1500,5", "1500"); vazio = null; inválido = NaN.
 * Com vírgula, os pontos são de milhar; sem vírgula, o ponto só é de milhar no formato "1.500" / "12.345.678".
 */
export const reais = (t: string): number | null => {
  const v = t
    .trim()
    .replace(/^R\$\s*/i, '')
    .trim();
  if (v === '') return null;
  let normal = '';
  if (v.includes(',')) {
    if (/^(\d{1,3}(\.\d{3})+|\d+),\d{1,2}$/.test(v)) normal = v.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(v)) {
    normal = v.replace(/\./g, '');
  } else if (/^\d+(\.\d{1,2})?$/.test(v)) {
    normal = v;
  }
  return normal === '' ? Number.NaN : Number(normal);
};
