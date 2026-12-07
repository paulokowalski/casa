import { arred, mesIdx, rotuloMes, somar } from '../parcelas';
import { gerarDicas } from './dicas';
import {
  cobrancasRecorrentes,
  comprasPequenas,
  maioresGastos,
  porCartao,
  porCategoria,
  porDiaDaSemana,
} from './gastos';
import { calcularCompromissos, projetar, terminamEsteMes } from './projecao';
import { calcularSaude } from './saude';
import type { Analise, EntradaAnalise, Parcela } from './tipos';

export type * from './tipos';
export { simularCompra } from './simulacao';

/** Análise do cartão no mês: totais, compromissos futuros, para onde foi o dinheiro, nota de saúde e dicas. */
export function calcularAnalise(e: EntradaAnalise): Analise {
  const refIdx = mesIdx(e.ref);
  const proj = projetar(e.registros);

  const totais = totaisDoMes(e.parcelasMes, e.parcelasAnteriores[0]);
  const { serie12, media6 } = historico(totais.totalMes, proj.porMes, refIdx, e.ref.ano);
  const compromissos = calcularCompromissos(proj, e.registros, totais.parcelado, refIdx, e.ref.ano);
  const orcamento = situacaoDoOrcamento(e, totais.totalMes, refIdx);

  const categorias = porCategoria(e.parcelasMes, e.parcelasAnteriores);
  const { diasSemana, fimDeSemana, pctFimDeSemana } = porDiaDaSemana(e.parcelasMes);
  const { recorrentes, totalRecorrente } = cobrancasRecorrentes(e.registros, refIdx);
  const pequenas = comprasPequenas(e.parcelasMes);

  const score = calcularSaude({
    totalMes: totais.totalMes,
    pctParcelado: totais.pctParcelado,
    media6,
    orcamento,
    serie12,
    registros: e.registros,
    refIdx,
  });
  const insights = gerarDicas({
    totalMes: totais.totalMes,
    pctParcelado: totais.pctParcelado,
    comprometidoFuturo: compromissos.comprometidoFuturo,
    categorias,
    recorrentes,
    totalRecorrente,
    pequenas,
    fimDeSemana,
    pctFimDeSemana,
    projecao12: compromissos.projecao12,
    terminos: proj.terminos,
  });

  return {
    refIdx,
    ...totais,
    media6,
    comprometidoFuturo: compromissos.comprometidoFuturo,
    qtdComprasComprometidas: compromissos.qtdComprasComprometidas,
    quitadoEmIdx: compromissos.quitadoEmIdx,
    terminamEsteMes: terminamEsteMes(e.parcelasMes),
    orcamento,
    serie12,
    projecao12: compromissos.projecao12,
    projecaoMapa: proj.parceladoPorMes,
    terminosPorMes: proj.terminos,
    proximasTerminar: compromissos.proximasTerminar,
    categorias,
    cartoes: porCartao(e.parcelasMes, totais.totalMes),
    diasSemana,
    pctFimDeSemana,
    ...maioresGastos(e.parcelasMes, totais.totalMes),
    recorrentes,
    totalRecorrente,
    pequenas,
    score,
    insights,
    economiaTotal: arred(insights.reduce((a, i) => a + (i.economia || 0), 0)),
  };
}

function totaisDoMes(parcelasMes: Parcela[], anterior: Parcela[] | undefined) {
  const totalMes = somar(parcelasMes.map((p) => Number(p.valorParcela || 0)));
  const parcelado = somar(parcelasMes.filter((p) => p.numeroTotalParcela > 1).map((p) => p.valorParcela));
  const totalMesAnterior = anterior && anterior.length > 0 ? somar(anterior.map((p) => p.valorParcela)) : null;
  return {
    totalMes,
    totalMesAnterior,
    variacaoMesAnterior:
      totalMesAnterior && totalMesAnterior > 0 ? (totalMes - totalMesAnterior) / totalMesAnterior : null,
    parcelado,
    aVista: arred(totalMes - parcelado),
    pctParcelado: totalMes > 0 ? parcelado / totalMes : 0,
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
