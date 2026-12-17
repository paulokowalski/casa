import type { Destaque } from '../../components/ui/Destaques';
import type { ProdutoInput, ProdutoMonitorado, ResumoPreco } from '../../types/precos';
import { formatCurrency } from '../../utils/format';

export const brl = (v: number) => formatCurrency(v, Number.isInteger(v));

export function regraAlerta(p: ProdutoMonitorado): string {
  const partes = [];
  if (p.precoAlvo) partes.push(`chegar a ${brl(p.precoAlvo)}`);
  partes.push(`ficar ${p.quedaPct}% abaixo da média`);
  return `Avisa ao ${partes.join(' ou ')}`;
}

export function paraInput(p: ProdutoMonitorado, ativo: boolean): ProdutoInput {
  return {
    nome: p.nome,
    ativo,
    termoBusca: p.termoBusca,
    deveConter: p.deveConter,
    naoConter: p.naoConter,
    precoAlvo: p.precoAlvo,
    precoMinimo: p.precoMinimo,
    quedaPct: p.quedaPct,
  };
}

/** Situação de um produto para o resumo do topo, ou null quando não há nada a destacar. */
export function destaqueProduto(p: ProdutoMonitorado): Destaque | null {
  const r = p.resumo;
  if (!r) return null;
  const alvo = `produto-${p.id}`;
  const agora = r.ultimo.preco;
  if (p.precoAlvo && agora <= p.precoAlvo)
    return { alvo, nome: p.nome, situacao: `no alvo: ${brl(agora)}`, tom: 'success' };
  if (r.media30Dias && agora <= r.media30Dias * (1 - p.quedaPct / 100))
    return {
      alvo,
      nome: p.nome,
      situacao: `${Math.round((1 - agora / r.media30Dias) * 100)}% abaixo da média`,
      tom: 'info',
    };
  return null;
}

export const fichaDoProduto = (p: ProdutoMonitorado): [string, string][] => [
  ['Pesquisa', p.termoBusca],
  ['Precisa ter', p.deveConter.join(', ') || 'qualquer anúncio'],
  ['Não pode ter', p.naoConter.join(', ') || '—'],
  ['Ignora abaixo de', p.precoMinimo ? brl(p.precoMinimo) : '—'],
];

/** Rodapé da média: buscas e, com média de 30 dias, quanto o preço de agora está acima ou abaixo dela. */
export function rodapeDaMedia(r: ResumoPreco): string {
  const variacaoMedia = r.media30Dias ? (r.ultimo.preco / r.media30Dias - 1) * 100 : null;
  return variacaoMedia === null
    ? `${r.buscas} busca${r.buscas === 1 ? '' : 's'}`
    : `agora ${variacaoMedia > 0 ? '+' : ''}${variacaoMedia.toFixed(1).replace('.', ',')}% · ${r.buscas} buscas`;
}

/** Linha do produto na lista de pausados. */
export const detalheDoPausado = (p: ProdutoMonitorado) =>
  (p.resumo ? `último ${brl(p.resumo.ultimo.preco)} · menor ${brl(p.resumo.minimo.preco)}` : 'sem buscas') +
  (p.precoAlvo ? ` · alvo ${brl(p.precoAlvo)}` : '');
