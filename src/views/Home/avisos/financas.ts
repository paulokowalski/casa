import type { FinancasHome } from '../useFinancasHome';
import type { Insight, LinhaConta } from '../../../lib/financas/visaoMensal';
import { MONTHS_PT } from '../../../utils/format';
import { nomeSemMarcacao } from '../../../lib/financas/parcelas';
import { contasService } from '../../../services/contas';
import { brl, diaMes, plural, lista, diasAte } from './comum';
import { PRIORIDADE } from '../../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../../types/avisos';

const DIAS_VENCIMENTO_PROXIMO = 3;
/** Até quantas contas viram um aviso cada (com o botão "Paguei"); acima disso vira um aviso só, com o total. */
const CONTAS_UMA_A_UMA = 3;

const acaoPaguei = (l: LinhaConta): InsightDia['acao'] =>
  l.lancamento
    ? { rotulo: 'Paguei', executar: () => contasService.atualizarLancamento(l.lancamento!.id, { paga: true }) }
    : undefined;
const DIA_FATURA_URGENTE = 20;
const DICAS_QUE_O_QUADRO_JA_MOSTRA = new Set(['renda', 'sobra']);

export function avisosFinancas(f: FinancasHome, agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  const { atual, proximo } = f;
  if (!atual.visao && !proximo.visao) return out;

  const vistas = new Set<string>();
  const contas = [...(atual.visao?.linhas ?? []), ...(proximo.visao?.linhas ?? [])].filter((l) => {
    if (l.tipo === 'CARTAO' || l.paga || !l.vencimento || vistas.has(l.chave)) return false;
    vistas.add(l.chave);
    return true;
  });
  const atrasadas = contas.filter((l) => diasAte(l.vencimento!, agora) < 0);
  const proximas = contas
    .filter((l) => {
      const d = diasAte(l.vencimento!, agora);
      return d >= 0 && d <= DIAS_VENCIMENTO_PROXIMO;
    })
    .sort((a, b) => a.vencimento!.localeCompare(b.vencimento!));

  if (atrasadas.length > 0 && atrasadas.length <= CONTAS_UMA_A_UMA) {
    for (const l of atrasadas)
      out.push({
        id: `conta-atrasada-${l.chave}`,
        icone: 'conta',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link: '/gestao-financeira',
        titulo: `${l.descricao} atrasada: ${brl(l.valor)}`,
        texto: `Venceu em ${diaMes(l.vencimento!)}. Se já pagou, marque como paga.`,
        acao: acaoPaguei(l),
      });
  } else if (atrasadas.length > 0) {
    const total = atrasadas.reduce((s, l) => s + l.valor, 0);
    out.push({
      id: 'contas-atrasadas',
      icone: 'conta',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: '/gestao-financeira',
      titulo: `${atrasadas.length} ${plural(atrasadas.length, 'conta atrasada', 'contas atrasadas')}: ${brl(total)}`,
      texto: `${lista(atrasadas.map((l) => `${l.descricao} (venceu ${diaMes(l.vencimento!)})`))}. Se já pagou, marque como paga.`,
    });
  }
  const quandoVence = (l: LinhaConta) => {
    const d = diasAte(l.vencimento!, agora);
    return d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`;
  };
  if (proximas.length > 0 && proximas.length <= CONTAS_UMA_A_UMA) {
    for (const l of proximas) {
      const d = diasAte(l.vencimento!, agora);
      out.push({
        id: `conta-vencendo-${l.chave}`,
        icone: 'conta',
        tom: d <= 1 ? 'ruim' : 'info',
        prioridade: d <= 1 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
        link: '/gestao-financeira',
        titulo: `${l.descricao} vence ${quandoVence(l)}: ${brl(l.valor)}`,
        texto: `Vencimento em ${diaMes(l.vencimento!)}.`,
        acao: acaoPaguei(l),
      });
    }
  } else if (proximas.length > 0) {
    const d = diasAte(proximas[0].vencimento!, agora);
    const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`;
    const total = proximas.reduce((s, l) => s + l.valor, 0);
    out.push({
      id: 'contas-vencendo',
      icone: 'conta',
      tom: d <= 1 ? 'ruim' : 'info',
      prioridade: d <= 1 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
      link: '/gestao-financeira',
      titulo:
        proximas.length === 1
          ? `${proximas[0].descricao} vence ${quando}: ${brl(proximas[0].valor)}`
          : `${proximas.length} contas vencem até ${diaMes(proximas[proximas.length - 1].vencimento!)}: ${brl(total)}`,
      texto:
        proximas.length === 1
          ? `Vencimento em ${diaMes(proximas[0].vencimento!)}.`
          : lista(proximas.map((l) => `${l.descricao} ${diaMes(l.vencimento!)} (${brl(l.valor)})`)),
    });
  }

  const faturaAtual = atual.visao?.linhas.find((l) => l.tipo === 'CARTAO');
  if (faturaAtual && !faturaAtual.paga && faturaAtual.valor > 0) {
    const urgente = agora.getDate() >= DIA_FATURA_URGENTE;
    out.push({
      id: 'fatura-aberta',
      icone: 'cartao',
      tom: urgente ? 'ruim' : 'neutro',
      prioridade: urgente ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
      link: '/gestao-financeira',
      titulo: `Fatura de ${MONTHS_PT[atual.mes - 1]} em aberto: ${brl(faturaAtual.valor)}`,
      texto: 'Ainda não marcada como paga na Gestão Financeira.',
    });
  }

  const parcelas = proximo.dados?.parcelasCartao ?? [];
  const terminam = parcelas.filter((p) => p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela);
  if (terminam.length > 0) {
    const libera = terminam.reduce((s, p) => s + p.valorParcela, 0);
    const depois = MONTHS_PT[proximo.mes % 12];
    out.push({
      id: 'cartao-terminam',
      icone: 'cartao',
      tom: 'bom',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/gestao-cartao',
      titulo: `Fatura cai ${brl(libera)} em ${depois}`,
      texto: `Última parcela em ${MONTHS_PT[proximo.mes - 1]}: ${lista(terminam.map((p) => nomeSemMarcacao(p.nomeCompra)))}.`,
    });
  }

  (proximo.visao?.insights ?? [])
    .filter((i) => !DICAS_QUE_O_QUADRO_JA_MOSTRA.has(i.id))
    .forEach((i) => out.push(daDicaFinanceira(i)));
  return out;
}

function daDicaFinanceira(i: Insight): InsightDia {
  const economiza = (i.economiaMensal ?? 0) > 0 || i.id.startsWith('antecipar-');
  const tom: InsightDia['tom'] =
    i.tone === 'error' ? 'ruim' : i.tone === 'warning' ? 'info' : i.tone === 'success' ? 'bom' : 'neutro';
  return {
    id: `financas-${i.id}`,
    icone: economiza ? 'dica' : 'conta',
    tom,
    prioridade: economiza
      ? PRIORIDADE.oportunidade
      : i.tone === 'neutral' || i.tone === 'brand'
        ? PRIORIDADE.curiosidade
        : PRIORIDADE.acompanhamento,
    link: '/gestao-financeira',
    titulo: i.titulo,
    texto: i.texto,
  };
}
