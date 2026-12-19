import type { OfertaPreco, PainelPrecos, PontoPrecoProduto, ProdutoMonitorado } from '../../types/precos';
import { formatDateTimeBR } from '../../utils/format';

export function subtituloDosPrecos(dados: Pick<PainelPrecos, 'geradoEm' | 'intervaloHoras'> | null): string {
  if (!dados?.geradoEm) return 'Histórico de preços do robô de preços';
  return `Última busca ${formatDateTimeBR(dados.geradoEm)} · a cada ${dados.intervaloHoras ?? '?'} h no Buscapé, na KaBuM! e na Eneba`;
}

export function avisoDoRobo(dados: Pick<PainelPrecos, 'desatualizado' | 'geradoEm'> | null): string | null {
  if (!dados?.desatualizado) return null;
  return dados.geradoEm
    ? 'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.'
    : 'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.';
}

export const rodapeDoAgora = (oferta: OfertaPreco) =>
  `${oferta.loja ?? '?'} (${oferta.fonte}) · ${formatDateTimeBR(oferta.em)}`;

export const rodapeDoMenor = (oferta: OfertaPreco) => `${oferta.loja ?? '?'} em ${formatDateTimeBR(oferta.em)}`;

export const pontosDoGrafico = (pontos: PontoPrecoProduto[]) =>
  pontos.map((p) => ({ t: Date.parse(p.em), preco: p.preco, loja: p.loja }));

export const mensagemDaPausa = (produto: Pick<ProdutoMonitorado, 'nome' | 'ativo'>) =>
  produto.ativo ? `"${produto.nome}" pausado.` : `"${produto.nome}" voltou a ser monitorado.`;

export const mensagemDoSalvo = (produto: Pick<ProdutoMonitorado, 'nome'> | null) =>
  produto ? `"${produto.nome}" salvo.` : 'Produto cadastrado. O robô já começa a buscar.';
