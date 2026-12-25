import type { OfertaPreco, PainelPrecos, PontoPrecoProduto, ProdutoMonitorado, ResumoPreco } from '../../types/precos';
import { formatDateTimeBR } from '../../utils/format';
import { relativo } from '../Servidor/formatos';
import { brl } from './apoio';

export function subtituloDosPrecos(dados: Pick<PainelPrecos, 'geradoEm' | 'intervaloHoras'> | null): string {
  if (!dados?.geradoEm) return 'Histórico de preços do robô de preços';
  return `Última busca ${formatDateTimeBR(dados.geradoEm)} · a cada ${dados.intervaloHoras ?? '?'} h no Buscapé, na KaBuM!, na Eneba e no Inter Shop`;
}

export function avisoDoRobo(dados: Pick<PainelPrecos, 'desatualizado' | 'geradoEm'> | null): string | null {
  if (!dados?.desatualizado) return null;
  return dados.geradoEm
    ? 'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.'
    : 'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.';
}

export const textoDoCashback = ({ cashback }: OfertaPreco): string | null =>
  cashback && `${brl(cashback.precoCheio)} na hora, ${cashback.percentual.toLocaleString('pt-BR')}% de volta`;

const comCashback = (texto: string, oferta: OfertaPreco) =>
  [texto, textoDoCashback(oferta)].filter(Boolean).join(' · ');

export const rodapeDoAgora = (oferta: OfertaPreco, instante = Date.now()) =>
  comCashback(`${oferta.loja ?? '?'} (${oferta.fonte}) · visto ${relativo(oferta.em, instante)}`, oferta);

export const rodapeDoMenor = (oferta: OfertaPreco) =>
  comCashback(`${oferta.loja ?? '?'} em ${formatDateTimeBR(oferta.em)}`, oferta);

export const precoDeAgora = ({ recente, ultimo }: ResumoPreco, instante = Date.now()) =>
  recente
    ? { valor: ultimo.preco, rodape: rodapeDoAgora(ultimo, instante) }
    : { valor: null, rodape: `sem preço recente · último ${brl(ultimo.preco)} em ${formatDateTimeBR(ultimo.em)}` };

export function avisoDeFalhas(falhasSeguidas: number): string | null {
  if (falhasSeguidas === 0) return null;
  const vezes = falhasSeguidas === 1 ? '1 vez' : `${falhasSeguidas} vezes seguidas`;
  return `O robô procurou ${vezes} e não achou. Confira as palavras obrigatórias e o preço mínimo.`;
}

export const semBuscas = ({ resumo, falhasSeguidas }: ProdutoMonitorado): string | null =>
  resumo
    ? null
    : (avisoDeFalhas(falhasSeguidas) ?? 'Ainda sem buscas: o robô confere os produtos novos a cada minuto.');

export const pontosDoGrafico = (pontos: PontoPrecoProduto[]) =>
  pontos.map((p) => ({ t: Date.parse(p.em), preco: p.preco, loja: p.loja }));

export const mensagemDaPausa = (produto: Pick<ProdutoMonitorado, 'nome' | 'ativo'>) =>
  produto.ativo ? `"${produto.nome}" pausado.` : `"${produto.nome}" voltou a ser monitorado.`;

export const mensagemDoSalvo = (produto: Pick<ProdutoMonitorado, 'nome'> | null) =>
  produto ? `"${produto.nome}" salvo.` : 'Produto cadastrado. O robô já começa a buscar.';
