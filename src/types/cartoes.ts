export interface Cartao {
  id: string;
  nome: string;
  diaVencimento: number | null;
  compras: number;
}

export interface CartaoInput {
  nome: string;
  diaVencimento: number | null;
}
