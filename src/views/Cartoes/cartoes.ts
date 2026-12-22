import { chartPalette } from '../../styles/tokens';
import type { Cartao } from '../../types/cartoes';

export interface DiaDoCartao {
  dia: number | null;
  valido: boolean;
}

const PRIMO_DO_HASH = 9973;
const ULTIMO_DIA_DO_MES = 31;

export function corDoCartao(nome: string): string {
  const soma = [...nome].reduce((acc, letra) => (acc * 31 + letra.charCodeAt(0)) % PRIMO_DO_HASH, 0);
  return chartPalette[soma % chartPalette.length];
}

export function diaDoCartao(texto: string): DiaDoCartao {
  if (texto === '') return { dia: null, valido: true };
  const dia = Number(texto);
  return { dia, valido: Number.isInteger(dia) && dia >= 1 && dia <= ULTIMO_DIA_DO_MES };
}

export const podeSalvar = ({ nome, diasValidos, ocupado }: { nome: string; diasValidos: boolean; ocupado: boolean }) =>
  nome.trim().length > 0 && diasValidos && !ocupado;

export function textoDosDias({
  diaFechamento,
  diaVencimento,
}: Pick<Cartao, 'diaFechamento' | 'diaVencimento'>): string {
  const vencimento = diaVencimento ? `Vence dia ${diaVencimento}` : 'Sem vencimento: fora da agenda';
  return diaFechamento ? `Fecha dia ${diaFechamento} · ${vencimento}` : vencimento;
}

export function ajudaDoFechamento({ dia, valido }: DiaDoCartao, diaVencimento: number | null): string {
  if (!valido) return 'De 1 a 31';
  if (dia === null) return 'Vazio: a 1ª parcela cai no mês seguinte ao da compra';
  if (diaVencimento === null) return 'Preencha também o vencimento para o cálculo valer';
  return 'Compra a partir desse dia vai para a fatura seguinte. Vale só para compras novas';
}

export const mensagemDoSalvo = (editando: boolean) => (editando ? 'Cartão salvo.' : 'Cartão cadastrado.');
