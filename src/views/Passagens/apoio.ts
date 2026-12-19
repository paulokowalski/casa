import type { Destaque } from '../../components/ui/Destaques';
import type { PontoDoGrafico } from '../../components/monitoramento/GraficoDePrecos';
import type { RotaPassagem, RotaPassagemInput, SeriePreco } from '../../types/passagens';
import { formatCurrency, formatDateBR } from '../../utils/format';

const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export const brl = (v: number) => formatCurrency(v, true);
const dataCurta = (iso: string) => formatDateBR(iso).slice(0, 5);
export const lista = (v: string[]) => v.join(', ');

export const chaveSerie = (s: SeriePreco) => `${s.origem}-${s.destino} ${s.ida}${s.volta ? `→${s.volta}` : ''}`;
export const rotuloSerie = (s: SeriePreco) =>
  `${s.origem}→${s.destino} ${dataCurta(s.ida)}${s.volta ? `–${dataCurta(s.volta)}` : ' só ida'}`;
export const escalas = (n: number | null) => (n === null ? '—' : n === 0 ? 'direto' : `${n} escala${n > 1 ? 's' : ''}`);

export const datas = (t: { ida: string; volta: string | null }) =>
  `${formatDateBR(t.ida)}${t.volta ? ` – ${formatDateBR(t.volta)}` : ' (só ida)'}`;

export function descreverDatas(r: RotaPassagem): string {
  if (r.datas.length > 0) {
    return r.datas
      .map((d) =>
        d.volta ? `ida ${formatDateBR(d.ida)}, volta ${formatDateBR(d.volta)}` : `${formatDateBR(d.ida)} (só ida)`,
      )
      .join(' · ');
  }
  const j = r.janela;
  if (!j) return '—';
  let t = `de ${formatDateBR(j.inicio)} a ${formatDateBR(j.fim)}`;
  if (j.passoDias && j.passoDias > 1) t += `, ida a cada ${j.passoDias} dias`;
  if (j.diasSemana?.length) t += `, só ${j.diasSemana.map((d) => DIAS_SEMANA[d]).join('/')}`;
  t += j.duracao ? `, viagem de ${j.duracao[0]} a ${j.duracao[1]} dias` : ' (só ida)';
  return t;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function descreverPassageiros(r: RotaPassagem): string {
  const partes = [plural(r.adultos, 'adulto', 'adultos')];
  if (r.criancas) partes.push(plural(r.criancas, 'criança', 'crianças'));
  if (r.bebesColo) partes.push(plural(r.bebesColo, 'bebê no colo', 'bebês no colo'));
  if (r.bebesAssento) partes.push(plural(r.bebesAssento, 'bebê c/ assento', 'bebês c/ assento'));
  return partes.join(', ');
}

export function regraAlerta(r: RotaPassagem): string {
  const partes = [];
  if (r.precoAlvo) partes.push(`abaixo de ${brl(r.precoAlvo)}`);
  partes.push(`${r.quedaPct}% abaixo da média de 30 dias`);
  return `Alerta ${partes.join(' ou ')}`;
}

export const fichaDaRota = (rota: RotaPassagem): [string, string][] => [
  ['Origem', lista(rota.origem)],
  ['Destino', lista(rota.destino)],
  ['Datas', descreverDatas(rota)],
  ['Tipo', rota.somenteIda ? 'Só ida' : 'Ida e volta'],
  ['Escalas', rota.maxEscalas === null ? 'qualquer' : rota.maxEscalas === 0 ? 'só direto' : `até ${rota.maxEscalas}`],
  ['Passageiros', descreverPassageiros(rota)],
  ['Preço-alvo', rota.precoAlvo ? brl(rota.precoAlvo) : '—'],
  ['Queda p/ alerta', `${rota.quedaPct}% abaixo da média`],
];

/** Uma linha por trecho; buscas da mesma rodada caem em segundos diferentes, então junta por minuto. */
export function pontosDasSeries(series: SeriePreco[]): PontoDoGrafico[] {
  const porMomento = new Map<number, PontoDoGrafico>();
  for (const s of series) {
    const k = chaveSerie(s);
    for (const p of s.pontos) {
      const minuto = Math.floor(new Date(p.em).getTime() / 60_000) * 60_000;
      const linha = porMomento.get(minuto) ?? { t: minuto };
      linha[k] = p.preco;
      porMomento.set(minuto, linha);
    }
  }
  return [...porMomento.values()].sort((a, b) => a.t - b.t);
}

/** Trechos mostrados de início na tabela e no gráfico; o resto fica no "ver todos". */
export const TRECHOS_VISIVEIS = 5;

export const maisBaratos = (series: SeriePreco[]) => [...series].sort((a, b) => a.ultimo.preco - b.ultimo.preco);

/** Média dos trechos pesada pelo número de buscas de cada um; 0 sem buscas. */
const mediaPesada = (series: SeriePreco[], total: number) =>
  total ? series.reduce((n, s) => n + s.media * s.buscas, 0) / total : 0;

/** Situação de uma rota para o resumo do topo, ou null quando não há nada a destacar. */
export function destaqueRota(r: RotaPassagem, series: SeriePreco[]): Destaque | null {
  if (series.length === 0) return null;
  const agora = maisBaratos(series)[0].ultimo.preco;
  const alvo = `rota-${r.id}`;
  if (r.precoAlvo && agora <= r.precoAlvo)
    return { alvo, nome: r.nome, situacao: `no alvo: ${brl(agora)}`, tom: 'success' };
  const media = mediaPesada(
    series,
    series.reduce((n, s) => n + s.buscas, 0),
  );
  if (media && agora <= media * (1 - r.quedaPct / 100))
    return { alvo, nome: r.nome, situacao: `${Math.round((1 - agora / media) * 100)}% abaixo da média`, tom: 'info' };
  return null;
}

/** Números do cartão da rota: trecho mais barato agora, menor preço já visto, média (arredondada) e buscas. */
export function resumoDaRota(series: SeriePreco[]) {
  const agora = series.length ? series.reduce((a, b) => (b.ultimo.preco < a.ultimo.preco ? b : a)) : null;
  const menor = series.length ? series.reduce((a, b) => (b.minimo.preco < a.minimo.preco ? b : a)) : null;
  const total = series.reduce((n, s) => n + s.buscas, 0);
  const media = total ? Math.round(mediaPesada(series, total)) : null;
  return { agora, menor, total, media };
}

/** O que se manda para a API ao pausar ou retomar a rota: tudo igual, só muda o "ativa". */
export function rotaPausadaOuRetomada(r: RotaPassagem): RotaPassagemInput {
  return {
    nome: r.nome,
    ativa: !r.ativa,
    origem: r.origem,
    destino: r.destino,
    datas: r.janela ? null : r.datas,
    janela: r.janela,
    precoAlvo: r.precoAlvo,
    maxEscalas: r.maxEscalas,
    quedaPct: r.quedaPct,
    adultos: r.adultos,
    criancas: r.criancas ?? 0,
    bebesAssento: r.bebesAssento ?? 0,
    bebesColo: r.bebesColo ?? 0,
  };
}

export const NOWRAP = { whiteSpace: 'nowrap' } as const;
