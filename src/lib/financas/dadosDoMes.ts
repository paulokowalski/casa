import { comprasService, despesasService } from '../../services/financas';
import { contasService, faturaService, rendaService } from '../../services/contas';
import { idxParaRef, mesIdx } from './parcelas';
import type { Competencia, Conta, Lancamento } from '../../types/contas';
import type { Parcela } from '../../types/financas';

/** O que a visão mensal precisa de uma pessoa: contas, cartão e renda (com 12 meses para trás). */
export interface DadosDoMes {
  lancamentos: Lancamento[];
  contas: Conta[];
  parcelasCartao: Parcela[];
  cartaoPorMes: Map<number, number>;
  renda: number | null;
  rendaHerdada: boolean;
  rendaDoCadastro: boolean;
  faturaPaga: boolean;
}

export const competenciaDe = (ano: number, mes: number): Competencia => `${ano}-${String(mes).padStart(2, '0')}`;

/** Usado pela Gestão Financeira e pelo resumo da tela inicial. */
export async function carregarDadosDoMes(
  pessoa: { id: number; nome: string },
  ano: number,
  mes: number,
): Promise<DadosDoMes> {
  const inicio = idxParaRef(mesIdx({ ano, mes }) - 11);
  const anosJanela = [...new Set([inicio.ano, ano])];
  const [lancamentos, contas, renda, parcelasCartao, despesasAnos, fatura] = await Promise.all([
    contasService.lancamentos(pessoa.id, competenciaDe(inicio.ano, inicio.mes), competenciaDe(ano, mes)),
    contasService.listar(pessoa.id),
    rendaService.obter(ano, mes, pessoa.id).catch(() => null),
    comprasService.parcelasDoMesSeguro(ano, mes, pessoa.nome),
    Promise.all(anosJanela.map((a) => despesasService.doAno(String(a), pessoa.nome).then((r) => [a, r] as const))),
    faturaService.obter(ano, mes, pessoa.id).catch(() => null),
  ]);
  const cartaoPorMes = new Map<number, number>();
  despesasAnos.forEach(([a, porMes]) =>
    Object.entries(porMes).forEach(([m, d]) => {
      cartaoPorMes.set(mesIdx({ ano: a, mes: Number(m) }), Number(d?.valorMes) || 0);
    }),
  );
  return {
    lancamentos,
    contas,
    parcelasCartao,
    cartaoPorMes,
    renda: renda?.valor ?? null,
    rendaHerdada: Boolean(renda?.herdada),
    rendaDoCadastro: Boolean(renda?.doCadastro),
    faturaPaga: Boolean(fatura?.paga),
  };
}
