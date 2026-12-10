import { arred, idxDaData, nomeSemMarcacao, rotuloMes, somar, valorDaParcela, valorParcelaDe } from '../parcelas';
import type { Analise, CompraRegistro, Parcela, Termino } from './tipos';

export interface Projecao {
  porMes: Record<number, number>;
  parceladoPorMes: Record<number, number>;
  terminos: Record<number, Termino[]>;
}

/** Espalha cada compra pelos meses das parcelas: a primeira cai no mês seguinte ao da compra e leva os centavos. */
export function projetar(registros: CompraRegistro[]): Projecao {
  const porMes: Record<number, number> = {};
  const parceladoPorMes: Record<number, number> = {};
  const terminos: Record<number, Termino[]> = {};
  registros.forEach((r) => {
    const inicio = idxDaData(r.dataCompra);
    const n = Number(r.numeroParcelas) || 1;
    if (inicio === null) return;
    const vp = valorParcelaDe(r.valorProduto, n);
    for (let k = 1; k <= n; k++) {
      const idx = inicio + k;
      // Os centavos que sobram da divisão vão na primeira parcela, como a API grava.
      const valor = valorDaParcela(r.valorProduto, n, k);
      porMes[idx] = arred((porMes[idx] || 0) + valor);
      if (n > 1) parceladoPorMes[idx] = arred((parceladoPorMes[idx] || 0) + valor);
    }
    if (n > 1) {
      const fim = inicio + n;
      (terminos[fim] = terminos[fim] || []).push({ nome: nomeSemMarcacao(r.nomeProduto), valorParcela: vp });
    }
  });
  return { porMes, parceladoPorMes, terminos };
}

type Compromissos = Pick<
  Analise,
  'comprometidoFuturo' | 'quitadoEmIdx' | 'qtdComprasComprometidas' | 'projecao12' | 'proximasTerminar'
>;

/** O que as compras parceladas ainda prendem dos próximos meses e quando cada uma termina. */
export function calcularCompromissos(
  proj: Projecao,
  registros: CompraRegistro[],
  parcelado: number,
  refIdx: number,
  anoRef: number,
): Compromissos {
  let comprometidoFuturo = 0;
  let quitadoEmIdx: number | null = null;
  Object.keys(proj.parceladoPorMes).forEach((k) => {
    const idx = Number(k);
    if (idx > refIdx && proj.parceladoPorMes[idx] > 0) {
      comprometidoFuturo += proj.parceladoPorMes[idx];
      if (quitadoEmIdx === null || idx > quitadoEmIdx) quitadoEmIdx = idx;
    }
  });
  const qtdComprasComprometidas = registros.filter((r) => {
    const ini = idxDaData(r.dataCompra);
    const n = Number(r.numeroParcelas) || 1;
    return n > 1 && ini !== null && ini + n > refIdx;
  }).length;

  const projecao12 = [];
  for (let i = 0; i < 12; i++) {
    const idx = refIdx + i;
    const valor = i === 0 ? parcelado : proj.parceladoPorMes[idx] || 0;
    const libera = somar((proj.terminos[idx - 1] || []).map((t) => t.valorParcela));
    projecao12.push({ idx, rotulo: rotuloMes(idx, anoRef), valor: arred(valor), libera: i === 0 ? 0 : libera });
  }

  const proximasTerminar = registros
    .filter((r) => (Number(r.numeroParcelas) || 1) > 1)
    .map((r) => {
      const ini = idxDaData(r.dataCompra) as number;
      const total = Number(r.numeroParcelas);
      const fimIdx = ini + total;
      const parcelaAtual = Math.max(0, Math.min(total, refIdx - ini));
      return {
        nome: nomeSemMarcacao(r.nomeProduto),
        parcelaAtual,
        total,
        valorParcela: valorParcelaDe(r.valorProduto, total),
        fimIdx,
        progresso: total > 0 ? parcelaAtual / total : 0,
      };
    })
    .filter((x) => x.fimIdx >= refIdx && x.parcelaAtual >= 1)
    .sort((a, b) => a.fimIdx - b.fimIdx || b.valorParcela - a.valorParcela)
    .slice(0, 6);

  return {
    comprometidoFuturo: arred(comprometidoFuturo),
    quitadoEmIdx,
    qtdComprasComprometidas,
    projecao12,
    proximasTerminar,
  };
}

export function terminamEsteMes(parcelasMes: Parcela[]): Analise['terminamEsteMes'] {
  const terminando = parcelasMes.filter((p) => p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela);
  return { qtd: terminando.length, libera: somar(terminando.map((p) => p.valorParcela)) };
}
