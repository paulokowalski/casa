import type { Destaque } from '../../components/ui/Destaques';
import type { ProdutoMonitorado, ResumoPreco } from '../../types/precos';
import { situacaoDoProduto } from '../../lib/precos';
import { formatCurrency, formatVariacao } from '../../utils/format';

export const brl = (v: number) => formatCurrency(v, Number.isInteger(v));

export function regraAlerta(p: ProdutoMonitorado): string {
  const partes = [];
  if (p.precoAlvo) partes.push(`chegar a ${brl(p.precoAlvo)}`);
  partes.push(`ficar ${p.quedaPct}% abaixo da média`);
  return `Avisa ao ${partes.join(' ou ')}`;
}

export const idDoCartao = (id: number | string) => `produto-${id}`;

/** Situação de um produto para o resumo do topo, ou null quando não há nada a destacar. */
export function destaqueProduto(p: ProdutoMonitorado): Destaque | null {
  const situacao = situacaoDoProduto(p);
  if (!situacao) return null;
  const comum = { alvo: idDoCartao(p.id), nome: p.nome };
  return situacao.tipo === 'alvo'
    ? { ...comum, situacao: `no alvo: ${brl(situacao.preco)}`, tom: 'success' }
    : { ...comum, situacao: `${situacao.queda}% abaixo da média`, tom: 'info' };
}

export const fichaDoProduto = (p: ProdutoMonitorado): [string, string][] => [
  ['Pesquisa', p.termoBusca],
  ['Precisa ter', p.deveConter.join(', ') || 'qualquer anúncio'],
  ['Não pode ter', p.naoConter.join(', ') || '—'],
  ['Ignora abaixo de', p.precoMinimo ? brl(p.precoMinimo) : '—'],
];

export function rodapeDaMedia(r: ResumoPreco, minimoDaMedia: number): string {
  if (!r.media30Dias) return `ainda sem média: ${r.buscasDaMedia} de ${minimoDaMedia} buscas`;
  const buscas = `${r.buscas} buscas`;
  if (!r.recente) return buscas;
  return `agora ${formatVariacao((r.ultimo.preco / r.media30Dias - 1) * 100)} · ${buscas}`;
}

/** Linha do produto na lista de pausados. */
export const detalheDoPausado = (p: ProdutoMonitorado) =>
  (p.resumo ? `último ${brl(p.resumo.ultimo.preco)} · menor ${brl(p.resumo.minimo.preco)}` : 'sem buscas') +
  (p.precoAlvo ? ` · alvo ${brl(p.precoAlvo)}` : '');
