import { capitalize } from '../../../utils/format';
import { arred, rotuloMesLongo } from '../parcelas';
import { fmt, pct } from './formato';
import type { Projecao } from './projecao';
import type { Analise, Insight } from './tipos';

export interface EntradaDicas {
  totalMes: number;
  pctParcelado: number;
  comprometidoFuturo: number;
  categorias: Analise['categorias'];
  recorrentes: Analise['recorrentes'];
  totalRecorrente: number;
  pequenas: Analise['pequenas'];
  fimDeSemana: number;
  pctFimDeSemana: number;
  projecao12: Analise['projecao12'];
  terminos: Projecao['terminos'];
}

/** Dicas de economia do mês, com a maior economia primeiro; as que não economizam um valor ficam no fim. */
export function gerarDicas(e: EntradaDicas): Insight[] {
  const insights: Insight[] = [
    ...categoriasAcimaDaMedia(e),
    ...recorrentes(e),
    ...pequenas(e),
    ...fimDeSemana(e),
    ...parcelamentos(e),
  ];

  insights.sort((a, b) => {
    if (a.economia === null && b.economia === null) return 0;
    if (a.economia === null) return 1;
    if (b.economia === null) return -1;
    return b.economia - a.economia;
  });

  if (insights.length === 0 && e.totalMes > 0) {
    insights.push({
      id: 'ok',
      tipo: 'positivo',
      titulo: 'Nada fora do padrão',
      descricao:
        'Nenhuma categoria subiu muito, não há cobranças recorrentes relevantes e o parcelado está controlado.',
      economia: null,
    });
  }
  return insights;
}

function categoriasAcimaDaMedia(e: EntradaDicas): Insight[] {
  return e.categorias
    .filter((c) => c.media !== null && c.delta !== null && c.delta > 0.15 && c.valor - (c.media as number) >= 50)
    .sort((a, b) => b.valor - (b.media as number) - (a.valor - (a.media as number)))
    .slice(0, 2)
    .map((c) => {
      const media = c.media as number;
      return {
        id: `cat-${c.nome}`,
        tipo: 'categoria',
        titulo: `${capitalize(c.nome)} subiu ${pct(c.delta as number)}`,
        descricao: `${fmt(c.valor)} este mês contra média de ${fmt(media)} nos meses anteriores. Voltar à média já economiza.`,
        economia: arred(c.valor - media),
      };
    });
}

function recorrentes(e: EntradaDicas): Insight[] {
  const { recorrentes: lista, totalRecorrente } = e;
  if (lista.length === 0) return [];
  const nomes = lista
    .slice(0, 3)
    .map((r) => capitalize(r.nome))
    .join(', ');
  return [
    {
      id: 'recorrentes',
      tipo: 'recorrente',
      titulo: `${lista.length} cobrança${lista.length > 1 ? 's' : ''} recorrente${lista.length > 1 ? 's' : ''}`,
      descricao: `Somam ${fmt(totalRecorrente)}/mês (${fmt(totalRecorrente * 12)}/ano): ${nomes}${lista.length > 3 ? '…' : ''}. Cancelar 1/3 delas economiza cerca de ${fmt(totalRecorrente / 3)}.`,
      economia: arred(totalRecorrente / 3),
    },
  ];
}

function pequenas(e: EntradaDicas): Insight[] {
  if (e.pequenas.qtd < 5) return [];
  return [
    {
      id: 'pequenas',
      tipo: 'pequenas',
      titulo: 'Efeito cafezinho',
      descricao: `${e.pequenas.qtd} compras abaixo de R$ 50 somam ${fmt(e.pequenas.total)}. Cortar metade delas faz diferença no fim do ano.`,
      economia: arred(e.pequenas.total / 2),
    },
  ];
}

function fimDeSemana(e: EntradaDicas): Insight[] {
  if (e.pctFimDeSemana < 0.4 || e.fimDeSemana < 100) return [];
  return [
    {
      id: 'fds',
      tipo: 'fimDeSemana',
      titulo: `Fim de semana pesa ${pct(e.pctFimDeSemana)}`,
      descricao: `Compras de sexta a domingo somam ${fmt(e.fimDeSemana)}. Planejar o lazer com um teto semanal reduz ~15%.`,
      economia: arred(e.fimDeSemana * 0.15),
    },
  ];
}

/** Sugere esperar o mês (dos próximos 6) em que mais parcelas terminam; sem ele, avisa o parcelado alto. */
function parcelamentos(e: EntradaDicas): Insight[] {
  let melhor: { idx: number; libera: number } | null = null;
  for (let i = 1; i <= 6; i++) {
    const p = e.projecao12[i];
    if (p && p.libera >= 100 && (!melhor || p.libera > melhor.libera)) melhor = { idx: p.idx, libera: p.libera };
  }
  if (melhor && e.pctParcelado > 0.2) {
    const nomes = (e.terminos[melhor.idx - 1] || [])
      .slice(0, 3)
      .map((t) => t.nome)
      .join(' e ');
    return [
      {
        id: 'segurar',
        tipo: 'segurar',
        titulo: `Segure novos parcelamentos até ${rotuloMesLongo(melhor.idx)}`,
        descricao: `Nesse mês ${nomes ? `terminam ${nomes}, ` : ''}liberando ${fmt(melhor.libera)}/mês. Parcelar antes disso aumenta o comprometimento do orçamento.`,
        economia: null,
        destaque: true,
      },
    ];
  }
  if (e.pctParcelado > 0.4) {
    return [
      {
        id: 'parcelado',
        tipo: 'parcelado',
        titulo: `Parcelas consomem ${pct(e.pctParcelado)} do mês`,
        descricao: `${fmt(e.comprometidoFuturo)} já estão comprometidos nos próximos meses. Evite novas compras parceladas até reduzir esse valor.`,
        economia: null,
        destaque: true,
      },
    ];
  }
  return [];
}
