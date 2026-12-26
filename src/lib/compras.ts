import type { Tone } from '../styles/tokens';
import { reais } from '../utils/numeroDigitado';

export interface ValorComparado {
  valorPago: number;
  mediaDaEpoca: number | null;
}

const VALOR_MAXIMO = 1_000_000;

export function erroDoValorPago(digitado: string): string | null {
  const valor = reais(digitado);
  if (valor === null || (valor > 0 && valor <= VALOR_MAXIMO)) return null;
  return 'De 0,01 a 1.000.000. Ex.: 1.234,50';
}

export function comparacaoComAMedia({ valorPago, mediaDaEpoca }: ValorComparado): { texto: string; tom: Tone } {
  if (mediaDaEpoca === null) return { texto: 'sem média na época', tom: 'neutral' };
  const pct = Math.round(Math.abs(1 - valorPago / mediaDaEpoca) * 100);
  if (pct === 0) return { texto: 'na média da época', tom: 'neutral' };
  return valorPago < mediaDaEpoca
    ? { texto: `${pct}% abaixo da média da época`, tom: 'success' }
    : { texto: `${pct}% acima da média da época`, tom: 'warning' };
}
