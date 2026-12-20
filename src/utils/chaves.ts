export function ehChaveDe<K extends string>(registro: Readonly<Record<K, unknown>>, valor: string): valor is K {
  return Object.hasOwn(registro, valor);
}

export function chavesDe<K extends string>(registro: Readonly<Record<K, unknown>>): K[] {
  return Object.keys(registro).filter((chave): chave is K => ehChaveDe(registro, chave));
}

export const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export function valorSimples(linha: unknown, campo: string): string | number | null {
  const valor = ehObjeto(linha) ? linha[campo] : null;
  return typeof valor === 'string' || typeof valor === 'number' ? valor : null;
}
