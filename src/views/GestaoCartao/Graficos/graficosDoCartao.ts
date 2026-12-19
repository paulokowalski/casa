export type FaixaDoDia = 'alta' | 'media' | 'baixa';

const INICIO_DA_FAIXA_ALTA = 0.75;
const INICIO_DA_FAIXA_MEDIA = 0.5;

export function maiorValor(itens: readonly { valor: number }[]): number {
  return Math.max(0, ...itens.map((item) => item.valor));
}

export function faixaDoDia(valor: number, maior: number): FaixaDoDia {
  if (valor >= maior * INICIO_DA_FAIXA_ALTA) return 'alta';
  return valor >= maior * INICIO_DA_FAIXA_MEDIA ? 'media' : 'baixa';
}

export function subtituloDosMaiores(quantidade: number, percentual: string): string | undefined {
  if (quantidade === 0) return undefined;
  return `Top ${quantidade} respondem por ${percentual} do total`;
}
