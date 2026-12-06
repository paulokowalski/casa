import type { InsightDia } from './useDashboardData';
import type { FinancasHome } from './useFinancasHome';
import type { Insight } from '../../lib/financas/visaoMensal';
import type { InternetAgora, ServidorHost, TesteVelocidade } from '../../types/servidor';
import type { Passagens } from '../../types/passagens';
import type { PainelPrecos } from '../../types/precos';
import type { Resumo as ResumoCrianca } from '../../modulos/crescimento/tipos';
import { MONTHS_PT, dateToISO } from '../../utils/format';
import { crescimentoApi } from '../../modulos/crescimento/api';
import { agendaService } from '../../services/agenda';
import { contasService } from '../../services/contas';
import type { LinhaConta } from '../../lib/financas/visaoMensal';
import type { ItemAgenda } from '../../types/agenda';

/**
 * Avisos do Resumo do dia vindos dos outros módulos. Regras para não repetir a tela inicial:
 * - totais do mês, fatura e sobra ficam no quadro "Minhas finanças" (aqui só vencimentos e dicas);
 * - "informe sua renda" e "sobra abaixo de 20%" já aparecem no cartão Sobra do quadro;
 * - dólar, FIPE e economia solar já têm cartões próprios.
 */

export const PRIORIDADE = { urgente: 1, oportunidade: 2, acompanhamento: 3, curiosidade: 4 } as const;

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
const pct = (v: number) => `${Math.round(Math.abs(v) * 100)}%`;
const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
const lista = (itens: string[], max = 3) =>
  itens.length <= max ? itens.join(', ') : `${itens.slice(0, max).join(', ')} e mais ${itens.length - max}`;

/** Dias de hoje até a data (ISO, só a parte da data); negativo = passou. */
export function diasAte(iso: string, agora = new Date()): number {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  const [ha, hm, hd] = dateToISO(agora).split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(ha, hm - 1, hd)) / 86_400_000);
}

const horasDesde = (iso: string, agora = Date.now()) => (agora - new Date(iso).getTime()) / 3_600_000;

// ---------- Finanças ----------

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
      texto: `Última parcela em ${MONTHS_PT[proximo.mes - 1]}: ${lista(terminam.map((p) => p.nomeCompra))}.`,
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

// ---------- Servidor e internet ----------

const HORAS_BACKUP_ATRASADO = 28;
const QUEDA_INTERNET = 0.2;

export function avisosServidor(h: ServidorHost | null): InsightDia[] {
  if (!h) return [];
  const link = '/servidor';
  const problemas = [...h.alertas.alertados, ...h.alertas.pendentes];
  if (problemas.length > 0) {
    return [
      {
        id: 'servidor-alertas',
        icone: 'servidor',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link,
        titulo: `Servidor com ${problemas.length} ${plural(problemas.length, 'alerta', 'alertas')}`,
        texto: lista(problemas),
      },
    ];
  }

  const out: InsightDia[] = [];
  const falhas: string[] = [];
  if (h.desatualizado) falhas.push('o monitor do servidor parou de enviar dados');
  const exec = h.backup.ultimaExecucao;
  if (exec.fim && !exec.rodandoAgora && !exec.sucesso) falhas.push('o último backup falhou');
  const atrasados = h.backup.repositorios.filter(
    (r) => r.idadeSegundos !== null && r.idadeSegundos / 3600 > HORAS_BACKUP_ATRASADO,
  );
  if (atrasados.length > 0) falhas.push(`backup atrasado em ${lista(atrasados.map((r) => r.nome))}`);
  if (h.unidadesFalhas.length > 0) falhas.push(`serviço com falha: ${lista(h.unidadesFalhas)}`);
  const desmontados = h.montagens.discos.filter((d) => !d.montado || d.somenteLeitura);
  if (desmontados.length > 0) falhas.push(`disco fora do ar ou só leitura: ${lista(desmontados.map((d) => d.ponto))}`);
  if (falhas.length > 0) {
    out.push({
      id: 'servidor-falhas',
      icone: 'servidor',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link,
      titulo: falhas.length === 1 ? 'Problema no servidor' : `${falhas.length} problemas no servidor`,
      texto: `${falhas.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()),
    });
  }

  const seg = h.atualizacoes.pacotesSeguranca;
  if (seg > 0 || h.atualizacoes.reinicioNecessario) {
    out.push({
      id: 'servidor-atualizacoes',
      icone: 'servidor',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link,
      titulo:
        seg > 0
          ? `${seg} ${plural(seg, 'atualização', 'atualizações')} de segurança no servidor`
          : 'Servidor precisa reiniciar',
      texto: h.atualizacoes.reinicioNecessario
        ? 'Uma atualização pede reinício para valer.'
        : 'Aplique quando puder para manter o servidor protegido.',
    });
  }
  return out;
}

export function avisosInternet(
  agora: InternetAgora | null,
  testes: TesteVelocidade[],
  instante = Date.now(),
): InsightDia[] {
  const link = '/servidor';
  if (agora && !agora.desatualizado && !agora.online) {
    return [
      {
        id: 'internet-fora',
        icone: 'internet',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link,
        titulo: 'Internet fora do ar',
        texto: 'O servidor não está conseguindo chegar à internet agora.',
      },
    ];
  }
  const ok = testes.filter((t) => t.ok && t.downloadMbps !== null);
  const media = (ts: TesteVelocidade[]) => ts.reduce((s, t) => s + (t.downloadMbps ?? 0), 0) / ts.length;
  const semana = ok.filter((t) => horasDesde(t.testadoEm, instante) <= 7 * 24);
  const anterior = ok.filter((t) => {
    const h = horasDesde(t.testadoEm, instante);
    return h > 7 * 24 && h <= 14 * 24;
  });
  if (semana.length === 0) return [];
  const atual = media(semana);
  const mbps = `${Math.round(atual)} Mbps`;
  if (anterior.length === 0) {
    return [
      {
        id: 'internet-semana',
        icone: 'internet',
        tom: 'neutro',
        prioridade: PRIORIDADE.curiosidade,
        link,
        titulo: `Internet com ${mbps} de média na semana`,
        texto: `${semana.length} ${plural(semana.length, 'teste', 'testes')} de velocidade nos últimos 7 dias.`,
      },
    ];
  }
  const antes = media(anterior);
  const variacao = atual / antes - 1;
  const caiu = variacao <= -QUEDA_INTERNET;
  return [
    {
      id: 'internet-semana',
      icone: 'internet',
      tom: caiu ? 'ruim' : variacao >= 0 ? 'bom' : 'neutro',
      prioridade: caiu ? PRIORIDADE.acompanhamento : PRIORIDADE.curiosidade,
      link,
      titulo: caiu
        ? `Internet ${pct(variacao)} mais lenta esta semana`
        : `Internet estável: ${mbps} de média na semana`,
      texto: `Download médio de ${mbps} contra ${Math.round(antes)} Mbps na semana anterior.`,
    },
  ];
}

// ---------- Robôs: passagens e preços ----------

const HORAS_OFERTA_RECENTE = 48;
const DESCONTO_PASSAGEM = 0.1;
const MIN_BUSCAS_PASSAGEM = 5;

export function avisosPassagens(p: Passagens | null, instante = Date.now()): InsightDia[] {
  if (!p) return [];
  const link = '/passagens';
  const out: InsightDia[] = [];
  if (p.desatualizado) {
    out.push({
      id: 'passagens-parado',
      icone: 'aviao',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link,
      titulo: 'Robô de passagens parado',
      texto: `Última busca ${new Date(p.geradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}; ele devia rodar a cada ${p.intervaloHoras} h.`,
    });
  }
  const recente = p.alertas
    .filter((a) => horasDesde(a.em, instante) <= HORAS_OFERTA_RECENTE)
    .sort((a, b) => a.preco - b.preco)[0];
  if (recente) {
    out.push({
      id: 'passagens-oferta',
      icone: 'aviao',
      tom: 'bom',
      prioridade: PRIORIDADE.oportunidade,
      link,
      titulo: `Passagem ${recente.origem} → ${recente.destino} por ${brl(recente.preco)}`,
      texto: `${recente.rota}: ida ${diaMes(recente.ida)}${recente.volta ? `, volta ${diaMes(recente.volta)}` : ''}. O robô avisou que o preço está bom.`,
    });
    return out;
  }
  const barata = p.historico
    .filter(
      (s) => s.buscas >= MIN_BUSCAS_PASSAGEM && s.media > 0 && s.ultimo.preco <= s.media * (1 - DESCONTO_PASSAGEM),
    )
    .sort((a, b) => a.ultimo.preco / a.media - b.ultimo.preco / b.media)[0];
  if (barata) {
    out.push({
      id: 'passagens-oferta',
      icone: 'aviao',
      tom: 'bom',
      prioridade: PRIORIDADE.oportunidade,
      link,
      titulo: `${barata.origem} → ${barata.destino} ${pct(1 - barata.ultimo.preco / barata.media)} abaixo do normal`,
      texto: `${brl(barata.ultimo.preco)} (média ${brl(barata.media)}), ida ${diaMes(barata.ida)}${barata.volta ? `, volta ${diaMes(barata.volta)}` : ''}.`,
    });
  }
  return out;
}

export function avisosPrecos(p: PainelPrecos | null, instante = Date.now()): InsightDia[] {
  if (!p) return [];
  const link = '/precos';
  const out: InsightDia[] = [];
  if (p.desatualizado && p.produtos.some((x) => x.ativo)) {
    out.push({
      id: 'precos-parado',
      icone: 'etiqueta',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link,
      titulo: 'Robô de preços parado',
      texto: p.geradoEm
        ? `Última busca ${new Date(p.geradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`
        : 'Ele ainda não rodou nenhuma vez.',
    });
  }
  const noAlvo = p.produtos.filter((x) => x.ativo && x.resumo && x.precoAlvo && x.resumo.ultimo.preco <= x.precoAlvo);
  const ids = new Set(noAlvo.map((x) => x.id));
  noAlvo.forEach((x) =>
    out.push({
      id: `precos-alvo-${x.id}`,
      icone: 'etiqueta',
      tom: 'bom',
      prioridade: PRIORIDADE.oportunidade,
      link,
      titulo: `${x.nome} no preço-alvo: ${brl(x.resumo!.ultimo.preco)}`,
      texto: `${x.resumo!.ultimo.loja ?? x.resumo!.ultimo.fonte}; o alvo é ${brl(x.precoAlvo!)}.`,
    }),
  );
  const vistos = new Set<number>();
  p.alertas
    .filter((a) => horasDesde(a.em, instante) <= HORAS_OFERTA_RECENTE && !ids.has(a.produtoId))
    .forEach((a) => {
      if (vistos.has(a.produtoId)) return;
      vistos.add(a.produtoId);
      out.push({
        id: `precos-alerta-${a.produtoId}`,
        icone: 'etiqueta',
        tom: 'bom',
        prioridade: PRIORIDADE.oportunidade,
        link,
        titulo: `${a.produto} por ${brl(a.preco)}`,
        texto: `${a.loja ?? 'Loja'}: ${a.motivos}.`,
      });
    });
  return out;
}

// ---------- Crescimento ----------

const DIAS_LEMBRETE_CONSULTA = 7;

export interface CriancaDoAviso {
  nome: string;
  podeEditar: boolean;
  resumo: ResumoCrianca;
}

export function avisosCrescimento(criancas: CriancaDoAviso[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  criancas.forEach(({ nome, podeEditar, resumo }) => {
    const primeiro = nome.trim().split(/\s+/)[0];
    const consulta = resumo.proximaConsulta;
    if (consulta) {
      const d = diasAte(consulta, agora);
      if (d >= 0 && d <= DIAS_LEMBRETE_CONSULTA) {
        out.push({
          id: `crescimento-consulta-${resumo.criancaId}`,
          icone: 'crianca',
          tom: d <= 1 ? 'ruim' : 'info',
          prioridade: d <= 1 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
          link: '/crescimento',
          titulo: `Consulta de ${primeiro} ${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`}`,
          texto: `Marcada para ${diaMes(consulta)}.`,
          acao:
            d === 0 && podeEditar
              ? {
                  rotulo: 'Já foi realizada',
                  executar: () => crescimentoApi.marcarRetornoRealizado(resumo.criancaId, consulta),
                }
              : undefined,
        });
      }
    }
    const atencao = resumo.alertas.filter((a) => a.nivel === 'ATENCAO');
    if (atencao.length > 0) {
      out.push({
        id: `crescimento-alertas-${resumo.criancaId}`,
        icone: 'crianca',
        tom: 'info',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/crescimento',
        titulo: `${primeiro}: ${atencao[0].titulo}`,
        texto:
          atencao.length > 1
            ? `E mais ${atencao.length - 1} ${plural(atencao.length - 1, 'ponto', 'pontos')} para olhar no Crescimento.`
            : 'Veja os detalhes no Crescimento.',
      });
    }
  });
  return out;
}

// ---------- Agenda ----------

export const DIAS_AGENDA_A_FRENTE = 7;
export const DIAS_AGENDA_ATRAS = 7;

const horaCurta = (h: string | null) => (h ? ` às ${h.slice(0, 5)}` : '');

export function avisosAgenda(itens: ItemAgenda[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  const meus = itens.filter((i) => i.tipo === 'COMPROMISSO' && !i.concluido && i.compromissoId);
  const ordenar = (a: ItemAgenda, b: ItemAgenda) =>
    a.data.localeCompare(b.data) || (a.hora ?? '').localeCompare(b.hora ?? '');

  meus
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return d === 0 || d === 1;
    })
    .sort(ordenar)
    .forEach((i) => {
      const d = diasAte(i.data, agora);
      out.push({
        id: `agenda-${i.compromissoId}`,
        icone: 'agenda',
        tom: d === 0 ? 'ruim' : 'info',
        prioridade: d === 0 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
        link: '/agenda',
        titulo: `${d === 0 ? 'Hoje' : 'Amanhã'}${horaCurta(i.hora)}: ${i.titulo}`,
        texto: i.local ? `Em ${i.local}.` : 'Compromisso da sua agenda.',
        acao:
          d === 0 && (!i.repeticao || i.repeticao === 'NAO')
            ? { rotulo: 'Feito', executar: () => agendaService.concluir(i.compromissoId!, true) }
            : undefined,
      });
    });

  const semana = meus
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return d >= 2 && d <= DIAS_AGENDA_A_FRENTE;
    })
    .sort(ordenar);
  if (semana.length > 0) {
    out.push({
      id: 'agenda-semana',
      icone: 'agenda',
      tom: 'neutro',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/agenda',
      titulo:
        semana.length === 1
          ? `${semana[0].titulo} em ${diaMes(semana[0].data)}`
          : `${semana.length} compromissos nos próximos ${DIAS_AGENDA_A_FRENTE} dias`,
      texto: lista(semana.map((i) => `${i.titulo} ${diaMes(i.data)}${horaCurta(i.hora)}`)),
    });
  }

  const passados = meus.filter((i) => diasAte(i.dataFim ?? i.data, agora) < 0);
  if (passados.length > 0) {
    out.push({
      id: 'agenda-passados',
      icone: 'agenda',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/agenda',
      titulo: `${passados.length} ${plural(passados.length, 'compromisso passou', 'compromissos passaram')} sem marcar como feito`,
      texto: `${lista(passados.sort(ordenar).map((i) => `${i.titulo} (${diaMes(i.data)})`))}. Marque na Agenda.`,
    });
  }

  itens
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return i.tipo === 'GOOGLE' && (d === 0 || d === 1);
    })
    .sort(ordenar)
    .forEach((i) => {
      const d = diasAte(i.data, agora);
      out.push({
        id: `agenda-${i.chave}-${i.data}`,
        icone: 'agenda',
        tom: d === 0 ? 'info' : 'neutro',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/agenda',
        titulo: `${d === 0 ? 'Hoje' : 'Amanhã'}${horaCurta(i.hora)}: ${i.titulo}`,
        texto: i.local ? `Em ${i.local}. Do Google Agenda.` : 'Do Google Agenda.',
      });
    });

  const feriados = itens
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return i.tipo === 'FERIADO' && d >= 0 && d <= DIAS_AGENDA_A_FRENTE;
    })
    .sort(ordenar);
  if (feriados.length > 0) {
    const d = diasAte(feriados[0].data, agora);
    out.push({
      id: 'agenda-feriados',
      icone: 'agenda',
      tom: 'bom',
      prioridade: PRIORIDADE.curiosidade,
      link: '/agenda',
      titulo:
        feriados.length === 1
          ? `${d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : diaMes(feriados[0].data)}: ${feriados[0].titulo}`
          : `${feriados.length} feriados e datas nos próximos ${DIAS_AGENDA_A_FRENTE} dias`,
      texto:
        feriados.length === 1
          ? 'Feriado ou data comemorativa.'
          : lista(feriados.map((i) => `${i.titulo} ${diaMes(i.data)}`)),
    });
  }

  itens
    .filter((i) => i.tipo === 'MESVERSARIO' && diasAte(i.data, agora) === 0)
    .forEach((i) =>
      out.push({
        id: `agenda-${i.chave}`,
        icone: 'crianca',
        tom: 'bom',
        prioridade: PRIORIDADE.curiosidade,
        link: i.link,
        titulo: `Hoje: ${i.titulo}`,
        texto: 'Dia da foto do álbum.',
      }),
    );
  return out;
}

/** Junta tudo: mais importante primeiro, sem repetir o mesmo id. */
export function ordenarAvisos(listas: InsightDia[][]): InsightDia[] {
  const vistos = new Set<string>();
  return listas
    .flat()
    .filter((a) => (vistos.has(a.id) ? false : (vistos.add(a.id), true)))
    .map((a, i) => ({ a, i }))
    .sort(
      (x, y) => (x.a.prioridade ?? PRIORIDADE.curiosidade) - (y.a.prioridade ?? PRIORIDADE.curiosidade) || x.i - y.i,
    )
    .map(({ a }) => a);
}
