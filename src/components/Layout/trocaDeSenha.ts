export interface FormTroca {
  atual: string;
  nova: string;
  repetida: string;
}

export const SENHA_MINIMA = 8;
export const SENHA_MAXIMA = 72;

const bytes = (texto: string) => new TextEncoder().encode(texto).length;

export function errosDaTroca({ atual, nova, repetida }: FormTroca): Partial<Record<keyof FormTroca, string>> {
  const erros: Partial<Record<keyof FormTroca, string>> = {};
  if (bytes(nova) > SENHA_MAXIMA) erros.nova = `Até ${SENHA_MAXIMA} caracteres (acento conta por dois)`;
  else if (nova && nova === atual) erros.nova = 'Igual à senha atual';
  if (nova && !nova.startsWith(repetida)) erros.repetida = 'Diferente da nova senha';
  return erros;
}

export const trocaCompleta = (form: FormTroca): boolean =>
  form.atual !== '' &&
  form.nova.length >= SENHA_MINIMA &&
  form.repetida === form.nova &&
  Object.keys(errosDaTroca(form)).length === 0;
