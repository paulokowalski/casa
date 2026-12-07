import type { Parcela } from '../../types/financas';
import { lerCancelamento, nomeSemMarcacao, partesData, resumoDoCancelamento, valorDaParcela } from './parcelas';

export type SituacaoParcelaCartao = 'COBRADA' | 'NESTE_MES' | 'A_COBRAR' | 'CANCELADA';

export interface ParcelaCartao {
  numero: number;
  /** aaaa-mm da fatura em que a parcela cai */
  competencia: string;
  /** aaaa-mm-dd: dia da compra, N meses depois */
  data: string;
  valor: number;
  situacao: SituacaoParcelaCartao;
}

export interface ExtratoCompra {
  nome: string;
  cartao: string;
  pessoa: string;
  categoria: string | null;
  dataCompra: string;
  valorParcela: number;
  totalParcelas: number;
  /** Parcelas que ficaram depois do cancelamento; igual ao total quando não foi cancelada. */
  parcelasMantidas: number;
  cancelada: boolean;
  /** Soma de todas as parcelas, inclusive as canceladas. */
  valorCompra: number;
  /** Centavos que a primeira parcela leva a mais, porque a divisão não deu exata. */
  centavosNaPrimeira: number;
  parcelas: ParcelaCartao[];
}

/** A parcela N cai no dia da compra N meses depois (no fim do mês, se o dia não existir), como a API gera. */
export function dataDaParcela(dataCompra: string, numero: number): string {
  const p = partesData(dataCompra);
  if (!p) return dataCompra;
  const alvo = p.ano * 12 + (p.mes - 1) + numero;
  const ano = Math.floor(alvo / 12);
  const mes = (alvo % 12) + 1;
  const dia = Math.min(p.dia, new Date(ano, mes, 0).getDate());
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Todas as parcelas de uma compra no cartão, a partir de qualquer parcela dela. `hoje` em aaaa-mm. */
export function montarExtratoCompra(p: Parcela, mesAtual: string): ExtratoCompra {
  const cancelamento = lerCancelamento(p.nomeCompra);
  const totalParcelas = cancelamento?.totalOriginal ?? p.numeroTotalParcela;
  const parcelasMantidas = cancelamento?.pagas ?? p.numeroTotalParcela;
  const original = resumoDoCancelamento(p, parcelasMantidas);
  const valorParcela = original.valorParcela;
  const valorDe = (numero: number) =>
    numero <= parcelasMantidas
      ? valorDaParcela(p.valorTotal, p.numeroTotalParcela, numero)
      : valorDaParcela(original.valorOriginal, totalParcelas, numero);

  const parcelas = Array.from({ length: totalParcelas }, (_, i): ParcelaCartao => {
    const numero = i + 1;
    const data = dataDaParcela(p.dataCompra, numero);
    const competencia = data.slice(0, 7);
    let situacao: SituacaoParcelaCartao;
    if (numero > parcelasMantidas) situacao = 'CANCELADA';
    else if (competencia < mesAtual) situacao = 'COBRADA';
    else if (competencia === mesAtual) situacao = 'NESTE_MES';
    else situacao = 'A_COBRAR';
    return { numero, competencia, data, valor: valorDe(numero), situacao };
  });

  return {
    nome: nomeSemMarcacao(p.nomeCompra),
    cartao: p.nomeCartao,
    pessoa: p.nomePessoa,
    categoria: p.categoria || null,
    dataCompra: p.dataCompra,
    valorParcela,
    totalParcelas,
    parcelasMantidas,
    cancelada: Boolean(cancelamento),
    valorCompra: original.valorOriginal,
    centavosNaPrimeira: Math.round((valorDe(1) - valorParcela) * 100) / 100,
    parcelas,
  };
}
