import type { Lancamento } from '../../types/contas';
import type { Parcela } from '../../types/financas';
import { dateToISO } from '../../utils/format';
import { idxDeCompetencia, soma } from './apoioDaVisao';
import { calcularFinanciamentos } from './financiamentosDaVisao';
import { gerarInsights } from './insightsDaVisao';
import { mesIdx, rotuloMes } from './parcelas';
import type {
  EntradaVisao,
  FaixaRegra,
  Grupo,
  LinhaConta,
  PontoSerie,
  SituacaoConta,
  VisaoMensal,
} from './tiposDaVisao';

export type {
  EntradaVisao,
  FaixaRegra,
  Financiamento,
  Grupo,
  Insight,
  LinhaConta,
  PontoSerie,
  SituacaoConta,
  VisaoMensal,
} from './tiposDaVisao';

const DIAS_PARA_VENCER_EM_BREVE = 7;
const MESES_DA_MEDIA_DO_CARTAO = 6;
const MESES_MINIMOS_PARA_MEDIA = 3;
const MESES_DA_SERIE = 12;
const MS_POR_DIA = 86_400_000;
const SEM_CATEGORIA = 'Outros';

function diasEntre(deISO: string, ateISO: string) {
  const [a, b] = [deISO, ateISO].map((s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
  return Math.round((b - a) / MS_POR_DIA);
}

export function situacaoDe(l: Lancamento, hoje: string): { situacao: SituacaoConta; dias: number } {
  const dias = diasEntre(hoje, l.vencimento);
  if (l.paga) return { situacao: 'paga', dias };
  if (dias < 0) return { situacao: 'atrasada', dias };
  if (dias === 0) return { situacao: 'hoje', dias };
  if (dias <= DIAS_PARA_VENCER_EM_BREVE) return { situacao: 'breve', dias };
  return { situacao: 'pendente', dias };
}

function descricaoDoTipo(l: Lancamento): string {
  if (l.tipo === 'PARCELADA' && l.numeroParcela) {
    const parcela = `Parcela ${l.numeroParcela} de ${l.totalParcelas}`;
    return (l.ultimaParcela ?? l.numeroParcela === l.totalParcelas) ? `${parcela} · última` : parcela;
  }
  return l.tipo === 'RECORRENTE' ? 'Todo mês' : 'Só neste mês';
}

function avisoDoValor(l: Lancamento): string | null {
  if (l.valorEstimado) return 'valor estimado: confirme quando a conta chegar';
  return l.debitoAutomatico ? 'débito automático' : null;
}

export function detalheLancamento(l: Lancamento): string {
  return [descricaoDoTipo(l), avisoDoValor(l)].filter(Boolean).join(' · ');
}

function agruparPorMes(lancamentos: Lancamento[]): Map<number, Lancamento[]> {
  const porMes = new Map<number, Lancamento[]>();
  lancamentos.forEach((l) => {
    const i = idxDeCompetencia(l.competencia);
    porMes.set(i, [...(porMes.get(i) ?? []), l]);
  });
  return porMes;
}

function montarGrupos(doMes: Lancamento[], cartaoMes: number, cartoes: string[]): Grupo[] {
  const porCategoria = new Map<string, Grupo>();
  doMes.forEach((l) => {
    const nome = l.categoria || SEM_CATEGORIA;
    const grupo = porCategoria.get(nome) ?? { nome, valor: 0, itens: [] };
    porCategoria.set(nome, { ...grupo, valor: grupo.valor + l.valor, itens: [...grupo.itens, l.descricao] });
  });
  const doCartao: Grupo[] =
    cartaoMes > 0 ? [{ nome: 'Cartão de crédito', valor: cartaoMes, itens: cartoes, cartao: true }] : [];
  return [...porCategoria.values(), ...doCartao].sort((a, b) => b.valor - a.valor);
}

function montarRegra(
  renda: number | null,
  contasMes: number,
  cartaoMes: number,
  sobra: number | null,
): FaixaRegra[] | null {
  if (!renda) return null;
  const sobraPct = sobra !== null ? sobra / renda : null;
  return [
    {
      nome: 'Essenciais',
      descricao: 'contas fixas',
      valor: contasMes,
      pct: contasMes / renda,
      meta: 0.5,
      acimaEhBom: false,
    },
    {
      nome: 'Estilo de vida',
      descricao: 'cartão de crédito',
      valor: cartaoMes,
      pct: cartaoMes / renda,
      meta: 0.3,
      acimaEhBom: false,
    },
    {
      nome: 'Sobra / reserva',
      descricao: 'o que fica',
      valor: Math.max(0, sobra ?? 0),
      pct: Math.max(0, sobraPct ?? 0),
      meta: 0.2,
      acimaEhBom: true,
    },
  ];
}

function linhaDoLancamento(l: Lancamento, hoje: string): LinhaConta {
  const { situacao, dias } = situacaoDe(l, hoje);
  return {
    chave: l.id,
    lancamento: l,
    descricao: l.descricao,
    detalhe: detalheLancamento(l),
    categoria: l.categoria || SEM_CATEGORIA,
    tipo: l.tipo,
    vencimento: l.vencimento,
    valor: l.valor,
    situacao,
    paga: l.paga,
    diasParaVencer: dias,
  };
}

function linhaDaFatura(parcelas: Parcela[], cartoes: string[], cartaoMes: number, faturaPaga: boolean): LinhaConta {
  return {
    chave: 'cartao',
    lancamento: null,
    descricao: 'Fatura do cartão',
    detalhe: `${cartoes.join(', ') || 'Cartões'} · ${parcelas.length} lançamento${parcelas.length === 1 ? '' : 's'}`,
    categoria: 'Cartão',
    tipo: 'CARTAO',
    vencimento: null,
    valor: cartaoMes,
    situacao: faturaPaga ? 'paga' : 'cartao',
    paga: faturaPaga,
    diasParaVencer: null,
  };
}

export function calcularVisao(e: EntradaVisao): VisaoMensal {
  const refIdx = mesIdx(e.ref);
  const hoje = dateToISO(e.hoje);
  const porMes = agruparPorMes(e.lancamentos);
  const doMes = porMes.get(refIdx) ?? [];

  const cartaoMes = soma(e.parcelasCartao.map((p) => Number(p.valorParcela) || 0));
  const cartaoDe = (i: number) => (i === refIdx ? cartaoMes : (e.cartaoPorMes.get(i) ?? 0));
  const contasDe = (i: number) => soma((porMes.get(i) ?? []).map((l) => l.valor));
  const cartoes = [...new Set(e.parcelasCartao.map((p) => p.nomeCartao).filter(Boolean))];

  const contasMes = contasDe(refIdx);
  const totalMes = contasMes + cartaoMes;
  const totalAnterior = contasDe(refIdx - 1) + cartaoDe(refIdx - 1);

  const anterioresCartao = Array.from({ length: MESES_DA_MEDIA_DO_CARTAO }, (_, k) => cartaoDe(refIdx - k - 1)).filter(
    (v) => v > 0,
  );
  const mediaCartao6 =
    anterioresCartao.length >= MESES_MINIMOS_PARA_MEDIA ? soma(anterioresCartao) / anterioresCartao.length : null;

  const renda = e.renda && e.renda > 0 ? e.renda : null;
  const sobra = renda !== null ? renda - totalMes : null;

  const pendentes = doMes.filter((l) => !l.paga);
  const faturaAPagar = cartaoMes > 0 && !e.faturaPaga;
  const proximo = pendentes
    .map((l) => l.vencimento)
    .filter((v) => v >= hoje)
    .sort()[0];

  const serie: PontoSerie[] = Array.from({ length: MESES_DA_SERIE }, (_, k) => {
    const idx = refIdx - (MESES_DA_SERIE - 1) + k;
    const contas = contasDe(idx);
    const cartao = cartaoDe(idx);
    return { idx, rotulo: rotuloMes(idx, e.ref.ano), contas, cartao, total: contas + cartao };
  });

  const linhasDasContas = doMes.map((l) => linhaDoLancamento(l, hoje));
  const linhas =
    cartaoMes > 0
      ? [linhaDaFatura(e.parcelasCartao, cartoes, cartaoMes, e.faturaPaga), ...linhasDasContas]
      : linhasDasContas;

  const base = {
    ref: e.ref,
    refIdx,
    totalMes,
    contasMes,
    qtdContas: doMes.length,
    cartaoMes,
    qtdCartao: e.parcelasCartao.length,
    cartoes,
    variacaoTotal: totalAnterior > 0 ? totalMes / totalAnterior - 1 : null,
    mediaCartao6,
    renda,
    sobra,
    sobraPct: renda !== null && sobra !== null ? sobra / renda : null,
    aPagar: soma(pendentes.map((l) => l.valor)) + (faturaAPagar ? cartaoMes : 0),
    qtdAPagar: pendentes.length + (faturaAPagar ? 1 : 0),
    proximoVencimento: proximo ?? null,
    grupos: montarGrupos(doMes, cartaoMes, cartoes),
    regra: montarRegra(renda, contasMes, cartaoMes, sobra),
    serie,
    financiamentos: calcularFinanciamentos(e.contas, doMes, refIdx),
    linhas,
  };
  const insights = gerarInsights(base, porMes, doMes);
  return { ...base, insights, economiaPossivel: soma(insights.map((i) => i.economiaMensal ?? 0)) };
}
