/** Ano e mês vindos do endereço (?ano=2027&mes=1), ou null quando faltam ou não fazem sentido. */
export function anoMesDaUrl(params: URLSearchParams): { ano: number; mes: number } | null {
  const ano = Number(params.get('ano'));
  const mes = Number(params.get('mes'));
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) return null;
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) return null;
  return { ano, mes };
}

/**
 * Copia de {@code params} com os valores trocados; null ou vazio tira o parâmetro. Devolve null quando nada muda, para
 * não gravar o mesmo endereço de novo.
 */
export function comParametros(
  params: URLSearchParams,
  valores: Record<string, string | number | null | undefined>,
): URLSearchParams | null {
  const novos = new URLSearchParams(params);
  for (const [chave, valor] of Object.entries(valores)) {
    if (valor === null || valor === undefined || valor === '') novos.delete(chave);
    else novos.set(chave, String(valor));
  }
  return novos.toString() === params.toString() ? null : novos;
}
