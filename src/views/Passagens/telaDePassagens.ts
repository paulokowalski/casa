import type { AlertaPassagem, Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import { formatDateTimeBR } from '../../utils/format';
import { relativo } from '../Servidor/formatos';
import { brl, descreverDatas, lista, regraAlerta } from './apoio';

const SEM_PRECO_RECENTE = 'sem preço recente';

export function subtituloDasPassagens(dados: Pick<Passagens, 'geradoEm' | 'intervaloHoras'> | null): string {
  if (!dados) return 'Histórico de preços do robô de passagens';
  return `Última atualização ${formatDateTimeBR(dados.geradoEm)} · busca a cada ${dados.intervaloHoras} h no Google Flights`;
}

export const quandoFoiVisto = (serie: SeriePreco, instante = Date.now()) =>
  `visto ${relativo(serie.ultimo.em, instante)}`;

export const precoDeAgora = (serie: SeriePreco) => (serie.recente ? brl(serie.ultimo.preco) : SEM_PRECO_RECENTE);

export const rodapeDoAgora = (serie: SeriePreco | null, instante = Date.now()) =>
  serie
    ? `${serie.origem}→${serie.destino} · ${serie.ultimo.cias} · ${quandoFoiVisto(serie, instante)}`
    : SEM_PRECO_RECENTE;

export const rodapeDoMenor = (serie: SeriePreco | null) =>
  serie ? `${serie.origem}→${serie.destino} em ${formatDateTimeBR(serie.minimo.em)}` : undefined;

export function rodapeDaMedia(serie: SeriePreco | null, minimoDaMedia: number): string | undefined {
  if (!serie) return undefined;
  const { origem, destino, media, buscasDaMedia } = serie;
  const trecho = `${origem}→${destino}`;
  if (media === null) return `${trecho} · ainda sem média (${buscasDaMedia} de ${minimoDaMedia} buscas)`;
  return `${trecho} · ${buscasDaMedia} busca${buscasDaMedia === 1 ? '' : 's'}`;
}

const trechoEDatas = (rota: RotaPassagem) => `${lista(rota.origem)} → ${lista(rota.destino)} · ${descreverDatas(rota)}`;

export const subtituloDaRota = (rota: RotaPassagem) => `${trechoEDatas(rota)} · ${regraAlerta(rota)}`;

export function faltaParaAIda(dias: number | null): string | null {
  if (dias === null || dias < 1) return null;
  return `${dias === 1 ? 'Falta 1 dia' : `Faltam ${dias} dias`} para a primeira ida.`;
}

export const detalheDaPausada = (rota: RotaPassagem) =>
  rota.precoAlvo ? `${trechoEDatas(rota)} · alvo ${brl(rota.precoAlvo)}` : trechoEDatas(rota);

export const mensagemDaPausa = (rota: RotaPassagem) =>
  rota.ativa ? `"${rota.nome}" pausada.` : `"${rota.nome}" voltou a ser monitorada.`;

export const mensagemDaRemocao = (nome: string, comHistorico: boolean) =>
  `"${nome}" removida${comHistorico ? ' com o histórico' : ''}.`;

export const mensagemDoSalvo = (rota: RotaPassagem | null) =>
  rota ? `"${rota.nome}" salva.` : 'Rota criada. O robô já começa a buscar.';

export const chaveDoAlerta = (a: AlertaPassagem) => `${a.rota}|${a.origem}|${a.destino}|${a.ida}|${a.volta}`;
