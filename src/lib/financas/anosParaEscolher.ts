export const anosParaEscolher = (anosCompra: number[], anoEscolhido: number, anoAtual: number): number[] =>
  [...new Set([...anosCompra, anoAtual, anoAtual + 1, anoEscolhido])].sort((a, b) => b - a);
