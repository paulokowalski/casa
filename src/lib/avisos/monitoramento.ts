import type { Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import type { PainelPrecos } from '../../types/precos';
import { situacaoDaRota, totalDeBuscas } from '../passagens';
import { brl, pct, diaMes, horasDesde } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const HORAS_OFERTA_RECENTE = 48;
const MIN_BUSCAS_PASSAGEM = 5;

const datasDoTrecho = (s: SeriePreco) => `ida ${diaMes(s.ida)}${s.volta ? `, volta ${diaMes(s.volta)}` : ''}`;

function avisosDaRota(rota: RotaPassagem, historico: SeriePreco[]): InsightDia[] {
  const series = historico.filter((s) => s.rota === rota.nome);
  const situacao = situacaoDaRota(rota, series);
  if (!situacao) return [];
  const { trecho } = situacao;
  const comum = {
    id: `passagens-rota-${rota.id}`,
    tom: 'bom' as const,
    prioridade: PRIORIDADE.oportunidade,
    link: '/passagens',
  };
  const caminho = `${trecho.origem} → ${trecho.destino}`;
  if (situacao.tipo === 'alvo')
    return [
      {
        ...comum,
        titulo: `${caminho} no preço-alvo: ${brl(trecho.ultimo.preco)}`,
        texto: `${rota.nome}: ${datasDoTrecho(trecho)}.`,
      },
    ];
  if (totalDeBuscas(series) < MIN_BUSCAS_PASSAGEM) return [];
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
  const link = '/passagens';
  const out: InsightDia[] = [];
  if (p.desatualizado) {
    out.push({
      id: 'passagens-parado',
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
      tom: 'bom',
      prioridade: PRIORIDADE.oportunidade,
      link,
      titulo: `Passagem ${recente.origem} → ${recente.destino} por ${brl(recente.preco)}`,
      texto: `${recente.rota}: ida ${diaMes(recente.ida)}${recente.volta ? `, volta ${diaMes(recente.volta)}` : ''}. O robô avisou que o preço está bom.`,
    });
    return out;
  }
  return [...out, ...p.rotas.filter((r) => r.ativa).flatMap((r) => avisosDaRota(r, p.historico))];
}

export function avisosPrecos(p: PainelPrecos | null, instante = Date.now()): InsightDia[] {
  if (!p) return [];
  const link = '/precos';
  const out: InsightDia[] = [];
  if (p.desatualizado && p.produtos.some((x) => x.ativo)) {
    out.push({
      id: 'precos-parado',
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
        tom: 'bom',
        prioridade: PRIORIDADE.oportunidade,
        link,
        titulo: `${a.produto} por ${brl(a.preco)}`,
        texto: `${a.loja ?? 'Loja'}: ${a.motivos}.`,
      });
    });
  return out;
}
