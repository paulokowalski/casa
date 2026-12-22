import { arred, idxDaData, nomeSemMarcacao, somar, valorDaParcela, valorParcelaDe } from '../parcelas';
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

export function terminamEsteMes(parcelasMes: Parcela[]): Analise['terminamEsteMes'] {
  const terminando = parcelasMes.filter((p) => p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela);
  return { qtd: terminando.length, libera: somar(terminando.map((p) => p.valorParcela)) };
}
