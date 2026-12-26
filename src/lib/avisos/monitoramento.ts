import type { Passagens, RotaPassagem } from '../../types/passagens';
import type { AlertaPreco, PainelPrecos, ProdutoMonitorado } from '../../types/precos';
import { estaMonitorada, mensagemSemPrecoNovo, seriesDaRota, situacaoDaRota } from '../passagens';
import { brl as precoExato, maisBaratoQueOPago, precoNaHora, situacaoDoProduto } from '../precos';
import { brl, pct, diaMes, horasDesde } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const HORAS_OFERTA_RECENTE = 48;

const datasDoTrecho = (t: { ida: string; volta: string | null }) =>
  `ida ${diaMes(t.ida)}${t.volta ? `, volta ${diaMes(t.volta)}` : ''}`;

function ofertaAvisada(rota: RotaPassagem, p: Passagens, instante: number) {
  const ofertas = p.alertas.flatMap((a) => (a.precoAgora === null ? [] : [{ ...a, precoAgora: a.precoAgora }]));
  return ofertas
    .filter((a) => a.rota === rota.nome && horasDesde(a.em, instante) <= HORAS_OFERTA_RECENTE)
    .sort((a, b) => a.precoAgora - b.precoAgora)[0];
}

function avisosDaRota(rota: RotaPassagem, p: Passagens, instante: number): InsightDia[] {
  const comum = {
    id: `passagens-rota-${rota.id}`,
    tom: 'bom' as const,
    prioridade: PRIORIDADE.oportunidade,
    link: `/passagens?rota=${rota.id}`,
  };
  const oferta = ofertaAvisada(rota, p, instante);
  if (oferta)
    return [
      {
        ...comum,
        titulo: `Passagem ${oferta.origem} → ${oferta.destino} por ${brl(oferta.precoAgora)}`,
        texto: `${rota.nome}: ${datasDoTrecho(oferta)}. O robô avisou que o preço está bom.`,
      },
    ];
  const situacao = situacaoDaRota(rota, seriesDaRota(p.historico, rota));
  if (!situacao) return [];
  const { trecho } = situacao;
  const caminho = `${trecho.origem} → ${trecho.destino}`;
  if (situacao.tipo === 'alvo')
    return [
      {
        ...comum,
        titulo: `${caminho} no preço-alvo: ${brl(trecho.ultimo.preco)}`,
        texto: `${rota.nome}: ${datasDoTrecho(trecho)}.`,
      },
    ];
  return [
    {
      ...comum,
      titulo: `${caminho} ${pct(situacao.queda)} abaixo do normal`,
      texto: `${brl(trecho.ultimo.preco)} (média ${brl(situacao.media)}), ${datasDoTrecho(trecho)}.`,
    },
  ];
}

export function avisosPassagens(p: Passagens | null, instante = Date.now()): InsightDia[] {
  if (!p) return [];
  const comum = { tom: 'ruim' as const, prioridade: PRIORIDADE.urgente, link: '/passagens' };
  const out: InsightDia[] = [];
  if (p.desatualizado) {
    out.push({
      ...comum,
      id: 'passagens-parado',
      titulo: 'Robô de passagens parado',
      texto: `Última busca ${new Date(p.geradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}; ele devia rodar a cada ${p.intervaloHoras} h.`,
    });
  }
  if (p.semPrecoDesde) {
    out.push({
      ...comum,
      id: 'passagens-sem-preco',
      titulo: 'Robô de passagens sem preços novos',
      texto: mensagemSemPrecoNovo(p.semPrecoDesde),
    });
  }
  return [...out, ...p.rotas.filter(estaMonitorada).flatMap((r) => avisosDaRota(r, p, instante))];
}

function avisoDaVigia(produto: ProdutoMonitorado): InsightDia[] {
  const { id, nome, vigia } = produto;
  const oferta = maisBaratoQueOPago(produto);
  if (!vigia || !oferta) return [];
  return [
    {
      id: `precos-vigia-${id}`,
      tom: 'bom',
      prioridade: PRIORIDADE.oportunidade,
      link: `/precos?produto=${id}`,
      titulo: `${nome} mais barato que o pago: ${precoExato(precoNaHora(oferta))}`,
      texto: `${oferta.loja ?? oferta.fonte}; foi comprado por ${precoExato(vigia.valorPago)}. A vigia vai até ${diaMes(vigia.ate)}.`,
    },
  ];
}

function avisoDoProduto(produto: ProdutoMonitorado, alertas: AlertaPreco[], instante: number): InsightDia[] {
  const { id, nome, ativo, resumo, precoAlvo } = produto;
  if (produto.vigia) return avisoDaVigia(produto);
  if (!ativo || !resumo?.recente) return [];
  const { preco, loja, fonte } = resumo.ultimo;
  const comum = { tom: 'bom' as const, prioridade: PRIORIDADE.oportunidade, link: `/precos?produto=${id}` };
  if (precoAlvo && situacaoDoProduto(produto)?.tipo === 'alvo')
    return [
      {
        ...comum,
        id: `precos-alvo-${id}`,
        titulo: `${nome} no preço-alvo: ${brl(preco)}`,
        texto: `${loja ?? fonte}; o alvo é ${brl(precoAlvo)}.`,
      },
    ];
  const alerta = alertas.find(
    (a) => a.produtoId === id && horasDesde(a.em, instante) <= HORAS_OFERTA_RECENTE && preco <= a.preco,
  );
  if (!alerta) return [];
  return [
    {
      ...comum,
      id: `precos-alerta-${id}`,
      titulo: `${nome} por ${brl(preco)}`,
      texto: `${loja ?? fonte}: ${alerta.motivos}.`,
    },
  ];
}

export function avisosPrecos(p: PainelPrecos | null, instante = Date.now()): InsightDia[] {
  if (!p) return [];
  const out: InsightDia[] = [];
  if (p.desatualizado && p.produtos.some((x) => x.ativo)) {
    out.push({
      id: 'precos-parado',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: '/precos',
      titulo: 'Robô de preços parado',
      texto: p.geradoEm
        ? `Última busca ${new Date(p.geradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`
        : 'Ele ainda não rodou nenhuma vez.',
    });
  }
  return [...out, ...p.produtos.flatMap((x) => avisoDoProduto(x, p.alertas, instante))];
}
