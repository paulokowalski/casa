import { arred, mesIdx, rotuloMes, somar } from '../parcelas';
import { composicaoDoMes } from '../transacoes';
import { cobrancasRecorrentes, maioresGastos, porCartao, porCategoria, porDiaDaSemana } from './gastos';
import { projetar, terminamEsteMes } from './projecao';
import type { Analise, EntradaAnalise, Parcela } from './tipos';

export type * from './tipos';
export { simularCompra } from './simulacao';

export function calcularAnalise(e: EntradaAnalise): Analise {
  const refIdx = mesIdx(e.ref);
  const proj = projetar(e.registros);

  const totais = totaisDoMes(e.parcelasMes, e.parcelasAnteriores[0]);
  const { serie12, media6 } = historico(totais.totalMes, proj.porMes, refIdx, e.ref.ano);
  const orcamento = situacaoDoOrcamento(e, totais.totalMes, refIdx);

  return {
    refIdx,
    ...totais,
    media6,
    terminamEsteMes: terminamEsteMes(e.parcelasMes),
    orcamento,
    serie12,
    projecaoMapa: proj.parceladoPorMes,
    terminosPorMes: proj.terminos,
    categorias: porCategoria(e.parcelasMes, e.parcelasAnteriores),
    cartoes: porCartao(e.parcelasMes, totais.totalMes),
    diasSemana: porDiaDaSemana(e.parcelasMes),
    ...maioresGastos(e.parcelasMes, totais.totalMes),
    recorrentes: cobrancasRecorrentes(e.registros, refIdx),
  };
}

function totaisDoMes(parcelasMes: Parcela[], anterior: Parcela[] | undefined) {
  const { total: totalMes, parcelado, aVista } = composicaoDoMes(parcelasMes);
  const totalMesAnterior = anterior && anterior.length > 0 ? somar(anterior.map((p) => p.valorParcela)) : null;
  return {
    totalMes,
    totalMesAnterior,
    variacaoMesAnterior:
      totalMesAnterior && totalMesAnterior > 0 ? (totalMes - totalMesAnterior) / totalMesAnterior : null,
    parcelado,
    aVista,
  };
}

/** Últimos 12 meses (o da tela pelo que veio do cartão; os outros pelas compras) e a média dos 6 anteriores. */
function historico(totalMes: number, porMes: Record<number, number>, refIdx: number, anoRef: number) {
  const serie12: Analise['serie12'] = [];
  for (let i = 11; i >= 0; i--) {
    const idx = refIdx - i;
    const valor = i === 0 ? totalMes : porMes[idx] || 0;
    serie12.push({ idx, rotulo: rotuloMes(idx, anoRef), valor: arred(valor), atual: i === 0 });
  }
  const ultimos6 = serie12.slice(5, 11).filter((s) => s.valor > 0);
  const media6 = ultimos6.length > 0 ? arred(ultimos6.reduce((a, s) => a + s.valor, 0) / ultimos6.length) : null;
  return { serie12, media6 };
}

function situacaoDoOrcamento(e: EntradaAnalise, totalMes: number, refIdx: number): Analise['orcamento'] {
  if (!e.orcamento || e.orcamento <= 0) return null;
  const hojeIdx = e.hoje.getFullYear() * 12 + e.hoje.getMonth();
  const diasRestantes = hojeIdx === refIdx ? new Date(e.ref.ano, e.ref.mes, 0).getDate() - e.hoje.getDate() : null;
  return {
    valor: e.orcamento,
    usadoPct: totalMes / e.orcamento,
    restante: arred(e.orcamento - totalMes),
    diasRestantes,
  };
}
