import { arred, idxDaData, valorParcelaDe } from '../parcelas';
import type { Analise, Simulacao } from './tipos';

/** Quanto uma compra nova pesa nos próximos meses e, se for parcelada, o melhor mês para fazê-la. */
export function simularCompra(
  analise: Analise,
  valor: number,
  numeroParcelas: number,
  dataCompra: string,
  orcamento: number | null,
): Simulacao | null {
  const ini = idxDaData(dataCompra);
  if (ini === null || !valor || valor <= 0) return null;
  const n = Math.max(1, numeroParcelas || 1);
  const vp = valorParcelaDe(valor, n);
  const primeiraIdx = ini + 1;
  const ultimaIdx = ini + n;
  const antes = analise.projecaoMapa[primeiraIdx] || 0;
  const depois = arred(antes + vp);
  const orc = orcamento && orcamento > 0 ? orcamento : null;

  let sugestao: Simulacao['sugestao'] = null;
  if (n > 1) {
    for (let m = primeiraIdx + 1; m <= primeiraIdx + 12; m++) {
      const comprometidoEm = analise.projecaoMapa[m] || 0;
      if (comprometidoEm + vp <= antes) {
        const nomes: string[] = [];
        for (let j = primeiraIdx; j < m; j++) {
          (analise.terminosPorMes[j] || []).forEach((t) => {
            if (nomes.indexOf(t.nome) < 0) nomes.push(t.nome);
          });
        }
        sugestao = { compraIdx: m - 1, nomes: nomes.slice(0, 3) };
        break;
      }
    }
  }

  return {
    valorParcela: vp,
    primeiraIdx,
    ultimaIdx,
    comprometidoAntes: arred(antes),
    comprometidoDepois: depois,
    pctOrcamentoAntes: orc ? antes / orc : null,
    pctOrcamentoDepois: orc ? depois / orc : null,
    sugestao,
  };
}
