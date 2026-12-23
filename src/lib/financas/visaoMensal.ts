import type { Fatura, Lancamento } from '../../types/contas';
import type { Parcela } from '../../types/financas';
import { dateToISO } from '../../utils/format';
import { idxDeCompetencia, soma, ultimoDiaDoMes } from './apoioDaVisao';
import { nomesJuntos } from './dadosDaCasa';
import type { Donos } from './dadosDoMes';
import { calcularFinanciamentos } from './financiamentosDaVisao';
import {
  chaveDaCategoria,
  dividirOrcamento,
  SEM_CATEGORIA,
  type CategoriasPorChave,
  type DivisaoDoOrcamento,
} from './orcamentoPorCategoria';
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
const NINGUEM: Donos = new Map();
const SEM_CADASTRO: CategoriasPorChave = new Map();

function diasEntre(deISO: string, ateISO: string) {
  const [a, b] = [deISO, ateISO].map((s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
  return Math.round((b - a) / MS_POR_DIA);
}

export function situacaoDe(
  l: Pick<Lancamento, 'vencimento' | 'paga'>,
  hoje: string,
): { situacao: SituacaoConta; dias: number } {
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

function montarGrupos(doMes: Lancamento[], parcelas: Parcela[], categorias: CategoriasPorChave): Grupo[] {
  const porCategoria = new Map<string, Grupo>();
  const juntar = (categoria: string | null | undefined, valor: number, item: string) => {
    const chave = chaveDaCategoria(categoria);
    const nome = categorias.get(chave)?.nome ?? (categoria || SEM_CATEGORIA);
    const grupo = porCategoria.get(chave) ?? { nome, valor: 0, itens: [] };
    porCategoria.set(chave, {
      nome: grupo.nome,
      valor: grupo.valor + valor,
      itens: grupo.itens.includes(item) ? grupo.itens : [...grupo.itens, item],
    });
  };
  doMes.forEach((l) => juntar(l.categoria, l.valor, l.descricao));
  parcelas.forEach((p) => juntar(p.categoria, Number(p.valorParcela) || 0, `Cartão ${p.nomeCartao}`));
  return [...porCategoria.values()].sort((a, b) => b.valor - a.valor);
}

function montarRegra(
  renda: number | null,
  { essenciais, estiloDeVida }: DivisaoDoOrcamento,
  sobra: number | null,
): FaixaRegra[] | null {
  if (!renda) return null;
  const sobraPct = sobra !== null ? sobra / renda : null;
  return [
    {
      nome: 'Essenciais',
      descricao: 'o que a casa precisa',
      valor: essenciais,
      pct: essenciais / renda,
      meta: 0.5,
      acimaEhBom: false,
    },
    {
      nome: 'Estilo de vida',
      descricao: 'o que dá para ajustar',
      valor: estiloDeVida,
      pct: estiloDeVida / renda,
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

const comDonos = (donos: Donos, id: string, detalhe: string): string =>
  [nomesJuntos(donos.get(id) ?? []), detalhe].filter(Boolean).join(' · ');

function linhaDoLancamento(l: Lancamento, hoje: string, donos: Donos): LinhaConta {
  const { situacao, dias } = situacaoDe(l, hoje);
  return {
    chave: l.id,
    lancamento: l,
    fatura: null,
    descricao: l.descricao,
    detalhe: comDonos(donos, l.contaId, detalheLancamento(l)),
    categoria: l.categoria || SEM_CATEGORIA,
    tipo: l.tipo,
    vencimento: l.vencimento,
    valor: l.valor,
    situacao,
    paga: l.paga,
    diasParaVencer: dias,
  };
}

function detalheDaFatura(f: Fatura, parcelas: Parcela[]): string {
  const quantidade = parcelas.filter((p) => p.nomeCartao === f.cartao).length;
  const lancamentos = `${quantidade} lançamento${quantidade === 1 ? '' : 's'}`;
  return f.vencimento === null ? `${lancamentos} · sem vencimento` : lancamentos;
}

function situacaoDaFatura(f: Fatura, hoje: string) {
  const { situacao, dias } = situacaoDe(
    { paga: f.paga, vencimento: f.vencimento ?? ultimoDiaDoMes(f.competencia) },
    hoje,
  );
  const aindaNoMes = f.vencimento === null && !f.paga && dias >= 0;
  return { situacao: aindaNoMes ? ('pendente' as const) : situacao, dias };
}

function linhaDaFatura(f: Fatura, parcelas: Parcela[], hoje: string, donos: Donos): LinhaConta {
  const { situacao, dias } = situacaoDaFatura(f, hoje);
  return {
    chave: `fatura-${f.cartaoId}-${f.competencia}`,
    lancamento: null,
    fatura: f,
    descricao: `Fatura ${f.cartao}`,
    detalhe: comDonos(donos, f.cartaoId, detalheDaFatura(f, parcelas)),
    categoria: 'Cartão',
    tipo: 'CARTAO',
    vencimento: f.vencimento,
    valor: f.total,
    situacao,
    paga: f.paga,
    diasParaVencer: dias,
  };
}

function porVencimento(a: LinhaConta, b: LinhaConta): number {
  if (a.vencimento === b.vencimento) return 0;
  if (a.vencimento === null) return 1;
  if (b.vencimento === null) return -1;
  return a.vencimento.localeCompare(b.vencimento);
}

export function calcularVisao(e: EntradaVisao): VisaoMensal {
  const refIdx = mesIdx(e.ref);
  const hoje = dateToISO(e.hoje);
  const porMes = agruparPorMes(e.lancamentos);
  const doMes = porMes.get(refIdx) ?? [];
  const donos = e.donos ?? NINGUEM;
  const categorias = e.categorias ?? SEM_CADASTRO;
  const orcamento = dividirOrcamento(doMes, e.parcelasCartao, categorias);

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

  const linhas = [
    ...doMes.map((l) => linhaDoLancamento(l, hoje, donos)),
    ...e.faturas.filter((f) => f.total > 0).map((f) => linhaDaFatura(f, e.parcelasCartao, hoje, donos)),
  ].sort(porVencimento);
  const pendentes = linhas.filter((l) => !l.paga);
  const proximo = pendentes.find((l) => l.vencimento !== null && l.vencimento >= hoje)?.vencimento;

  const serie: PontoSerie[] = Array.from({ length: MESES_DA_SERIE }, (_, k) => {
    const idx = refIdx - (MESES_DA_SERIE - 1) + k;
    const contas = contasDe(idx);
    const cartao = cartaoDe(idx);
    return { idx, rotulo: rotuloMes(idx, e.ref.ano), contas, cartao, total: contas + cartao };
  });

  return {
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
    aPagar: soma(pendentes.map((l) => l.valor)),
    qtdAPagar: pendentes.length,
    proximoVencimento: proximo ?? null,
    grupos: montarGrupos(doMes, e.parcelasCartao, categorias),
    regra: montarRegra(renda, orcamento, sobra),
    semClassificacao: orcamento.semClassificacao,
    serie,
    financiamentos: calcularFinanciamentos(e.contas, doMes, refIdx, donos),
    linhas,
  };
}
