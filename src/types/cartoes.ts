export interface Cartao {
  id: string;
  nome: string;
  diaFechamento: number | null;
  diaVencimento: number | null;
  compras: number;
}

export interface CartaoInput {
  nome: string;
  diaFechamento: number | null;
  diaVencimento: number | null;
}

export interface ParcelaDaFatura {
  compraId: string;
  produto: string;
  pessoa: string;
  dataCompra: string;
  dataParcela: string;
  numeroParcela: number;
  numeroParcelas: number;
  valor: number;
}

export interface FaturaDoCartao {
  ano: number;
  mes: number;
  total: number;
  paga: boolean;
  dataPagamento: string | null;
  parcelas: ParcelaDaFatura[];
}

export interface FaturaEmAberto {
  cartaoId: string;
  ano: number;
  mes: number;
  total: number;
  vencimento: string | null;
}

export interface SituacaoDaFatura {
  ano: number;
  mes: number;
  paga: boolean;
  dataPagamento: string | null;
}
