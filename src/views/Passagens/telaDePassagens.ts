import type { AlertaPassagem, Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import { formatDateTimeBR } from '../../utils/format';
import { brl, descreverDatas, lista, regraAlerta } from './apoio';

export function subtituloDasPassagens(dados: Pick<Passagens, 'geradoEm' | 'intervaloHoras'> | null): string {
  if (!dados) return 'Histórico de preços do robô de passagens';
  return `Última atualização ${formatDateTimeBR(dados.geradoEm)} · busca a cada ${dados.intervaloHoras} h no Google Flights`;
}

export const seriesDaRota = (historico: SeriePreco[] | undefined, rota: RotaPassagem) =>
  historico?.filter((s) => s.rota === rota.nome) ?? [];

export const rodapeDoAgora = (serie: SeriePreco | null) =>
  serie ? `${serie.origem}→${serie.destino} · ${serie.ultimo.cias}` : undefined;

export const rodapeDoMenor = (serie: SeriePreco | null) =>
  serie ? `${serie.origem}→${serie.destino} em ${formatDateTimeBR(serie.minimo.em)}` : undefined;

export const rodapeDaMediaDasBuscas = (total: number) => `${total} busca${total === 1 ? '' : 's'}`;

const trechoEDatas = (rota: RotaPassagem) => `${lista(rota.origem)} → ${lista(rota.destino)} · ${descreverDatas(rota)}`;

export const subtituloDaRota = (rota: RotaPassagem) => `${trechoEDatas(rota)} · ${regraAlerta(rota)}`;

export const detalheDaPausada = (rota: RotaPassagem) =>
  rota.precoAlvo ? `${trechoEDatas(rota)} · alvo ${brl(rota.precoAlvo)}` : trechoEDatas(rota);

export const mensagemDaPausa = (rota: RotaPassagem) =>
  rota.ativa ? `"${rota.nome}" pausada.` : `"${rota.nome}" voltou a ser monitorada.`;

export const mensagemDaRemocao = (nome: string, comHistorico: boolean) =>
  `"${nome}" removida${comHistorico ? ' com o histórico' : ''}.`;

export const mensagemDoSalvo = (rota: RotaPassagem | null) =>
  rota ? `"${rota.nome}" salva.` : 'Rota criada. O robô já começa a buscar.';

export const chaveDoAlerta = (a: AlertaPassagem) => `${a.rota}|${a.origem}|${a.destino}|${a.ida}|${a.volta}`;
