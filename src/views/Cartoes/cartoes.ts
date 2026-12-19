import { chartPalette } from '../../styles/tokens';

const PRIMO_DO_HASH = 9973;
const ULTIMO_DIA_DO_MES = 31;

export function corDoCartao(nome: string): string {
  const soma = [...nome].reduce((acc, letra) => (acc * 31 + letra.charCodeAt(0)) % PRIMO_DO_HASH, 0);
  return chartPalette[soma % chartPalette.length];
}

export function diaDoVencimento(texto: string): { dia: number | null; valido: boolean } {
  if (texto === '') return { dia: null, valido: true };
  const dia = Number(texto);
  return { dia, valido: Number.isInteger(dia) && dia >= 1 && dia <= ULTIMO_DIA_DO_MES };
}

export const podeSalvar = ({ nome, diaValido, ocupado }: { nome: string; diaValido: boolean; ocupado: boolean }) =>
  nome.trim().length > 0 && diaValido && !ocupado;

export const textoDoVencimento = (dia: number | null) => (dia ? `Vence dia ${dia}` : 'Sem vencimento: fora da agenda');

export const mensagemDoSalvo = (editando: boolean) => (editando ? 'Cartão salvo.' : 'Cartão cadastrado.');
