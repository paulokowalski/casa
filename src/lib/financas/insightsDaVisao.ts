import type { Lancamento } from '../../types/contas';
import type { Tone } from '../../styles/tokens';
import { formatCurrency, formatPercent } from '../../utils/format';
import { diaDe, idxDeCompetencia, soma } from './apoioDaVisao';
import { rotuloMes, rotuloMesLongo } from './parcelas';
import type { BaseDaVisao, Insight } from './tiposDaVisao';

const ORDEM_DOS_TONS: Tone[] = ['error', 'warning', 'success', 'info', 'brand', 'violet', 'neutral'];
const FOLGA_SOBRE_A_MEDIA = 1.1;
const META_DE_SOBRA = 0.2;
const SOBRA_CRITICA = 0.1;
const REAJUSTE_MINIMO = 1.03;
const SUBIDA_MINIMA_EM_TRES_MESES = 1.1;
const DIAS_DA_JANELA = 5;
const ULTIMO_DIA_DE_INICIO = 26;
const PARTE_MINIMA_CONCENTRADA = 0.5;
const PARCELAS_PARA_SUGERIR_JUROS = 6;

const mesNome = (idx: number) => rotuloMesLongo(idx).toLowerCase();

function cartaoAcimaDaMedia(v: BaseDaVisao): Insight[] {
  if (!v.mediaCartao6 || v.cartaoMes <= v.mediaCartao6 * FOLGA_SOBRE_A_MEDIA) return [];
  const excesso = v.cartaoMes - v.mediaCartao6;
  return [
    {
      id: 'cartao-media',
      tone: 'error',
      titulo: `Cartão ${formatPercent(v.cartaoMes / v.mediaCartao6 - 1)} acima da sua média`,
      texto: `${formatCurrency(v.cartaoMes, true)} neste mês contra média de ${formatCurrency(v.mediaCartao6, true)} nos 6 meses anteriores. Voltar à média libera cerca de ${formatCurrency(excesso, true)}.`,
      tag: 'Atenção',
      economiaMensal: excesso,
    },
  ];
}

function rendaESobra(v: BaseDaVisao): Insight[] {
  if (v.renda === null) {
    return [
      {
        id: 'renda',
        tone: 'info',
        titulo: 'Informe sua renda líquida',
        texto: 'Com a renda, a tela mostra quanto sobra no mês e se o orçamento está equilibrado na regra 50/30/20.',
        tag: 'Dica',
      },
    ];
  }
  if (v.sobraPct === null || v.sobraPct >= META_DE_SOBRA) return [];
  return [
    {
      id: 'sobra',
      tone: v.sobraPct < SOBRA_CRITICA ? 'error' : 'warning',
      titulo:
        v.sobraPct < 0
          ? `Gastos passaram a renda em ${formatCurrency(-(v.sobra ?? 0), true)}`
          : `Sobra de ${formatPercent(v.sobraPct)} da renda`,
      texto: `A meta é guardar pelo menos 20% (${formatCurrency(v.renda * META_DE_SOBRA, true)}). Faltam ${formatCurrency(v.renda * META_DE_SOBRA - (v.sobra ?? 0), true)} para chegar lá.`,
      tag: 'Meta 20%',
    },
  ];
}

function agruparPorConta(porMes: Map<number, Lancamento[]>): Lancamento[][] {
  const porConta = new Map<string, Lancamento[]>();
  [...porMes.values()].flat().forEach((l) => porConta.set(l.contaId, [...(porConta.get(l.contaId) ?? []), l]));
  return [...porConta.values()];
}

const porCompetencia = (a: Lancamento, b: Lancamento) => a.competencia.localeCompare(b.competencia);

function reajusteDaConta(lancamentos: Lancamento[], refIdx: number): Insight[] {
  if (lancamentos[0].valorVariavel || lancamentos[0].tipo === 'UNICA') return [];
  const ordenados = [...lancamentos].sort(porCompetencia);
  for (let i = ordenados.length - 1; i > 0; i--) {
    const anterior = ordenados[i - 1];
    const atual = ordenados[i];
    if (idxDeCompetencia(atual.competencia) > refIdx) continue;
    if (atual.valor > anterior.valor * REAJUSTE_MINIMO) {
      return [
        {
          id: `reajuste-${atual.contaId}`,
          tone: 'warning',
          titulo: `${atual.descricao} subiu ${formatPercent(atual.valor / anterior.valor - 1)} em ${mesNome(idxDeCompetencia(atual.competencia))}`,
          texto: `Passou de ${formatCurrency(anterior.valor)} para ${formatCurrency(atual.valor)}. Vale comparar com outras opções antes do próximo reajuste.`,
          tag: 'Revisar',
        },
      ];
    }
  }
  return [];
}

function parcelamentosQueTerminam(v: BaseDaVisao, doMes: Lancamento[]): Insight[] {
  const terminam = doMes.filter(
    (l) => l.tipo === 'PARCELADA' && l.numeroParcela && (l.ultimaParcela ?? l.numeroParcela === l.totalParcelas),
  );
  if (terminam.length === 0) return [];
  const libera = soma(terminam.map((l) => l.valor));
  return [
    {
      id: 'terminam',
      tone: 'success',
      titulo:
        terminam.length === 1
          ? `${terminam[0].descricao} termina este mês`
          : `${terminam.length} parcelamentos terminam este mês`,
      texto: `A partir de ${mesNome(v.refIdx + 1)} sobram ${formatCurrency(libera, true)}/mês. Programe essa quantia direto para a reserva antes que ela vire gasto.`,
      tag: `+${formatCurrency(libera, true)}/mês`,
    },
  ];
}

function subidaEmTresMeses(lancamentos: Lancamento[], v: BaseDaVisao): Insight[] {
  if (!lancamentos[0].valorVariavel) return [];
  const reais = lancamentos
    .filter((l) => !l.valorEstimado && idxDeCompetencia(l.competencia) <= v.refIdx)
    .sort(porCompetencia)
    .slice(-3);
  if (reais.length < 3) return [];
  const [a, b, c] = reais;
  if (!(a.valor < b.valor && b.valor < c.valor && c.valor >= a.valor * SUBIDA_MINIMA_EM_TRES_MESES)) return [];
  const diferenca = c.valor - a.valor;
  return [
    {
      id: `subindo-${c.contaId}`,
      tone: 'info',
      titulo: `${c.descricao} subiu 3 meses seguidos`,
      texto: `De ${formatCurrency(a.valor)} em ${rotuloMes(idxDeCompetencia(a.competencia), v.ref.ano)} para ${formatCurrency(c.valor)} em ${rotuloMes(idxDeCompetencia(c.competencia), v.ref.ano)} (+${formatPercent(c.valor / a.valor - 1)}). Vale procurar a causa; voltar ao valor anterior economiza ${formatCurrency(diferenca)}/mês.`,
      tag: `−${formatCurrency(diferenca, true)}/mês`,
      economiaMensal: diferenca,
    },
  ];
}

const naJanela = (l: Lancamento, inicio: number) =>
  diaDe(l.vencimento) >= inicio && diaDe(l.vencimento) <= inicio + DIAS_DA_JANELA;

function vencimentosConcentrados(v: BaseDaVisao, doMes: Lancamento[]): Insight[] {
  const pendentes = doMes.filter((l) => !l.paga);
  if (pendentes.length < 2 || v.contasMes <= 0) return [];
  let melhor = { de: 0, valor: 0, qtd: 0 };
  for (let dia = 1; dia <= ULTIMO_DIA_DE_INICIO; dia++) {
    const janela = pendentes.filter((l) => naJanela(l, dia));
    const valor = soma(janela.map((l) => l.valor));
    if (valor > melhor.valor) melhor = { de: dia, valor, qtd: janela.length };
  }
  if (melhor.qtd < 2 || melhor.valor < v.contasMes * PARTE_MINIMA_CONCENTRADA) return [];
  const dias = pendentes.filter((l) => naJanela(l, melhor.de)).map((l) => diaDe(l.vencimento));
  return [
    {
      id: 'concentrados',
      tone: 'brand',
      titulo: 'Vencimentos concentrados',
      texto: `${formatCurrency(melhor.valor, true)} em ${melhor.qtd} contas vencem entre os dias ${Math.min(...dias)} e ${Math.max(...dias)}. Mudar o vencimento de alguma delas para outra data alivia o caixa nessa semana.`,
      tag: 'Dica',
    },
  ];
}

function antecipacoes(v: BaseDaVisao): Insight[] {
  return v.financiamentos
    .filter((f) => f.restantes >= 1)
    .flatMap((f): Insight[] => {
      if (f.jurosMes && f.jurosMes > 0) {
        const valorHoje = f.valor / Math.pow(1 + f.jurosMes / 100, f.restantes);
        const economia = f.valor - valorHoje;
        if (economia < 1) return [];
        return [
          {
            id: `antecipar-${f.contaId}`,
            tone: 'violet',
            titulo: `Antecipar parcelas de ${f.descricao}`,
            texto: `Com juros de ${f.jurosMes.toLocaleString('pt-BR')}% a.m., a última parcela em aberto (${f.ultima}ª) quitada hoje sairia por cerca de ${formatCurrency(valorHoje, true)} em vez de ${formatCurrency(f.valor, true)}: ${formatCurrency(economia, true)} a menos em cada parcela antecipada, das últimas para as primeiras.`,
            tag: 'Dica',
          },
        ];
      }
      if (f.restantes < PARCELAS_PARA_SUGERIR_JUROS) return [];
      return [
        {
          id: `juros-${f.contaId}`,
          tone: 'violet',
          titulo: `${f.descricao}: faltam ${f.restantes} parcelas`,
          texto: `São ${formatCurrency(f.saldo, true)} a pagar. Informe a taxa de juros no cadastro para calcular quanto você economiza antecipando parcelas.`,
          tag: 'Dica',
        },
      ];
    });
}

function valoresEstimados(doMes: Lancamento[]): Insight[] {
  const estimadas = doMes.filter((l) => l.valorEstimado && !l.paga);
  if (estimadas.length === 0) return [];
  return [
    {
      id: 'estimadas',
      tone: 'neutral',
      titulo: `${estimadas.length} conta${estimadas.length === 1 ? '' : 's'} com valor estimado`,
      texto: `${estimadas.map((l) => l.descricao).join(', ')}: confirme o valor quando a conta chegar para os totais e alertas ficarem exatos.`,
      tag: 'Pendente',
    },
  ];
}

export function gerarInsights(v: BaseDaVisao, porMes: Map<number, Lancamento[]>, doMes: Lancamento[]): Insight[] {
  const porConta = agruparPorConta(porMes);
  const lista = [
    ...cartaoAcimaDaMedia(v),
    ...rendaESobra(v),
    ...porConta.flatMap((ls) => reajusteDaConta(ls, v.refIdx)),
    ...parcelamentosQueTerminam(v, doMes),
    ...porConta.flatMap((ls) => subidaEmTresMeses(ls, v)),
    ...vencimentosConcentrados(v, doMes),
    ...antecipacoes(v),
    ...valoresEstimados(doMes),
  ];
  return lista.sort((a, b) => ORDEM_DOS_TONS.indexOf(a.tone) - ORDEM_DOS_TONS.indexOf(b.tone));
}
