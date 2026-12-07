import {
  arred,
  DIAS_SEMANA,
  idxDaData,
  lerCancelamento,
  nomeSemMarcacao,
  normalizar,
  partesData,
  somar,
} from '../parcelas';
import type { Analise, CompraRegistro, Parcela } from './tipos';

function agrupar(parcelas: Parcela[], chave: (p: Parcela) => string): Record<string, number> {
  const mapa: Record<string, number> = {};
  parcelas.forEach((p) => {
    const k = chave(p);
    mapa[k] = arred((mapa[k] || 0) + Number(p.valorParcela || 0));
  });
  return mapa;
}

const categoriaDe = (p: Parcela) => normalizar(p.categoria) || 'SEM CATEGORIA';

/** 0 = segunda ... 6 = domingo. */
function diaDaSemana(data: string): number | null {
  const p = partesData(data);
  if (!p) return null;
  const d = new Date(p.ano, p.mes - 1, p.dia).getDay();
  return d === 0 ? 6 : d - 1;
}

/** Cada categoria do mês com a média dos meses anteriores que têm dados. */
export function porCategoria(parcelasMes: Parcela[], parcelasAnteriores: Parcela[][]): Analise['categorias'] {
  const catAtual = agrupar(parcelasMes, categoriaDe);
  const catAnteriores = parcelasAnteriores.filter((l) => l && l.length > 0).map((l) => agrupar(l, categoriaDe));
  return Object.keys(catAtual)
    .map((nome) => {
      const valor = catAtual[nome];
      let media: number | null = null;
      if (catAnteriores.length > 0) {
        media = arred(catAnteriores.reduce((a, m) => a + (m[nome] || 0), 0) / catAnteriores.length);
      }
      const delta = media && media > 0 ? (valor - media) / media : null;
      return { nome, valor, media, delta };
    })
    .sort((a, b) => b.valor - a.valor);
}

export function porCartao(parcelasMes: Parcela[], totalMes: number): Analise['cartoes'] {
  const mapa = agrupar(parcelasMes, (p) => normalizar(p.nomeCartao) || 'SEM CARTÃO');
  return Object.keys(mapa)
    .map((nome) => ({ nome, valor: mapa[nome], pct: totalMes > 0 ? mapa[nome] / totalMes : 0 }))
    .sort((a, b) => b.valor - a.valor);
}

/** Compras à vista por dia da semana; fim de semana conta de sexta a domingo. */
export function porDiaDaSemana(parcelasMes: Parcela[]) {
  const dias = [0, 0, 0, 0, 0, 0, 0];
  parcelasMes
    .filter((p) => p.numeroTotalParcela === 1 && p.valorParcela > 0)
    .forEach((p) => {
      const d = diaDaSemana(p.dataCompra);
      if (d !== null) dias[d] = arred(dias[d] + p.valorParcela);
    });
  const totalDias = dias.reduce((a, b) => a + b, 0);
  const fimDeSemana = dias[4] + dias[5] + dias[6];
  return {
    diasSemana: dias.map((valor, i) => ({ dia: DIAS_SEMANA[i], valor })),
    fimDeSemana,
    pctFimDeSemana: totalDias > 0 ? fimDeSemana / totalDias : 0,
  };
}

export function maioresGastos(parcelasMes: Parcela[], totalMes: number): Pick<Analise, 'topGastos' | 'pctTop5'> {
  const ordenadas = parcelasMes.slice().sort((a, b) => b.valorParcela - a.valorParcela);
  const topGastos = ordenadas.slice(0, 5).map((p) => ({
    nome: nomeSemMarcacao(p.nomeCompra),
    valor: p.valorParcela,
    detalhe: p.numeroTotalParcela > 1 ? `${p.numeroParcela}/${p.numeroTotalParcela}` : normalizar(p.nomeCartao),
  }));
  return { topGastos, pctTop5: totalMes > 0 ? somar(topGastos.map((t) => t.valor)) / totalMes : 0 };
}

interface GrupoRecorrente {
  meses: Record<number, number>;
  repetidoNoMes: boolean;
  ultimoIdx: number;
  ultimoValor: number;
  nome: string;
}

/**
 * Compra à vista com o mesmo nome em pelo menos 3 dos últimos 8 meses, uma vez por mês, com valor quase igual
 * (variação até 10%) e vista nos últimos 3 meses: parece assinatura.
 */
export function cobrancasRecorrentes(
  registros: CompraRegistro[],
  refIdx: number,
): Pick<Analise, 'recorrentes' | 'totalRecorrente'> {
  const janelaIni = refIdx - 7;
  const grupos: Record<string, GrupoRecorrente> = {};
  registros
    .filter(
      (r) => (Number(r.numeroParcelas) || 1) === 1 && Number(r.valorProduto) > 0 && !lerCancelamento(r.nomeProduto),
    )
    .forEach((r) => {
      const idx = idxDaData(r.dataCompra);
      if (idx === null || idx < janelaIni || idx > refIdx) return;
      const chave = normalizar(r.nomeProduto);
      const g = (grupos[chave] = grupos[chave] || {
        meses: {},
        repetidoNoMes: false,
        ultimoIdx: -1,
        ultimoValor: 0,
        nome: chave,
      });
      if (g.meses[idx] !== undefined) g.repetidoNoMes = true;
      g.meses[idx] = Number(r.valorProduto);
      if (idx >= g.ultimoIdx) {
        g.ultimoIdx = idx;
        g.ultimoValor = Number(r.valorProduto);
      }
    });
  const recorrentes = Object.keys(grupos)
    .map((k) => grupos[k])
    .filter((g) => {
      const valores = Object.keys(g.meses).map((k) => g.meses[Number(k)]);
      if (valores.length < 3 || g.repetidoNoMes) return false;
      if (g.ultimoIdx < refIdx - 2) return false;
      const min = Math.min.apply(null, valores);
      const max = Math.max.apply(null, valores);
      return max > 0 && min / max >= 0.9;
    })
    .map((g) => ({ nome: g.nome, valorMensal: g.ultimoValor, meses: Object.keys(g.meses).length }))
    .sort((a, b) => b.valorMensal - a.valorMensal);
  return { recorrentes, totalRecorrente: somar(recorrentes.map((r) => r.valorMensal)) };
}

const LIMITE_COMPRA_PEQUENA = 50;

export function comprasPequenas(parcelasMes: Parcela[]): Analise['pequenas'] {
  const lista = parcelasMes.filter(
    (p) => p.numeroTotalParcela === 1 && p.valorParcela > 0 && p.valorParcela < LIMITE_COMPRA_PEQUENA,
  );
  return { qtd: lista.length, total: somar(lista.map((p) => p.valorParcela)) };
}
