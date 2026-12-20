import type { Conta, Lancamento } from '../../types/contas';
import { idxDeCompetencia } from './apoioDaVisao';
import type { Financiamento } from './tiposDaVisao';

function financiamentoDe(conta: Conta, doMes: Lancamento[], refIdx: number): Financiamento | null {
  const { totalParcelas: total, parcelaInicial, competenciaFim } = conta;
  if (conta.tipo !== 'PARCELADA' || !total || !parcelaInicial || !competenciaFim) return null;
  const inicioIdx = idxDeCompetencia(conta.competenciaInicio);
  const fimIdx = idxDeCompetencia(competenciaFim);
  const noMes = doMes.find((l) => l.contaId === conta.id);
  const parcela = noMes?.numeroParcela ?? parcelaInicial + (refIdx - inicioIdx);
  const ultima = parcelaInicial + (fimIdx - inicioIdx);
  const restantes = Math.max(0, ultima - parcela);
  return {
    contaId: conta.id,
    descricao: conta.descricao,
    valor: conta.valor,
    parcela,
    total,
    ultima,
    restantes,
    saldo: restantes * conta.valor,
    fimIdx,
    jurosMes: conta.jurosMes,
    antecipadas: conta.parcelasAntecipadas ?? 0,
    antecipaveis: conta.parcelasAntecipaveis ?? 0,
  };
}

export function calcularFinanciamentos(contas: Conta[], doMes: Lancamento[], refIdx: number): Financiamento[] {
  return contas
    .map((conta) => financiamentoDe(conta, doMes, refIdx))
    .filter((f): f is Financiamento => f !== null && f.parcela >= 1 && f.parcela <= f.total && refIdx <= f.fimIdx)
    .sort((a, b) => b.saldo - a.saldo);
}
