import type { Passagens } from '../../../types/passagens';
import type { PainelPrecos } from '../../../types/precos';
import { brl, pct, diaMes, horasDesde } from './comum';
import { PRIORIDADE } from '../../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../../types/avisos';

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
