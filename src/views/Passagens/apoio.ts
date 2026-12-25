import type { Destaque } from '../../components/ui/Destaques';
import type { LinhaDoGrafico, PontoDoGrafico } from '../../components/monitoramento/GraficoDePrecos';
import type { RotaPassagem, SeriePreco } from '../../types/passagens';
import { maisBaratos, melhorPrecoDeAgora, situacaoDaRota } from '../../lib/passagens';
import { formatCurrency, formatDateBR } from '../../utils/format';

const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

export const brl = (v: number) => formatCurrency(v, true);
export const dataCurta = (iso: string) => formatDateBR(iso).slice(0, 5);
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

export function oQueOPrecoInclui(r: RotaPassagem): string {
  const { adultos, criancas, bebesAssento, bebesColo } = r;
  const partes = [`Total para ${plural(adultos + criancas + bebesAssento, 'passageiro', 'passageiros')}`];
  if (criancas) partes.push(criancas === 1 ? 'criança contada como adulto' : 'crianças contadas como adultos');
  if (bebesAssento)
    partes.push(
      bebesAssento === 1 ? 'bebê com assento contado como adulto' : 'bebês com assento contados como adultos',
    );
  if (bebesColo) partes.push(`sem a taxa ${bebesColo === 1 ? 'do bebê de colo' : 'dos bebês de colo'}`);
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
  ['O preço inclui', oQueOPrecoInclui(rota)],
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

export function pontosDoMelhorPreco(series: SeriePreco[], validadeMinutos: number): PontoDoGrafico[] {
  const validade = validadeMinutos * 60_000;
  const rotulos = new Map(series.map((s) => [chaveSerie(s), rotuloSerie(s)]));
  const ultimos = new Map<string, { preco: number; t: number }>();
  const pontos = pontosDasSeries(series).map(({ t, ...precos }) => {
    for (const [chave, preco] of Object.entries(precos)) ultimos.set(chave, { preco: Number(preco), t });
    const [chave, { preco }] = [...ultimos]
      .filter(([, ultimo]) => t - ultimo.t <= validade)
      .reduce((menor, outro) => (outro[1].preco < menor[1].preco ? outro : menor));
    return { t, melhor: preco, trecho: rotulos.get(chave) };
  });
  const completos = pontos.filter(({ t }) => t - pontos[0].t >= validade);
  return completos.length > 1 ? completos : pontos;
}

export function diaDaSemana(iso: string): string {
  const domingoZero = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return DIAS_SEMANA[(domingoZero + 6) % 7];
}

/** Trechos mostrados de início na tabela e no gráfico; o resto fica no "ver todos". */
export const TRECHOS_VISIVEIS = 5;

export { maisBaratos };

const LINHA_DO_MELHOR: LinhaDoGrafico[] = [{ chave: 'melhor', rotulo: 'Melhor preço' }];

interface GraficoPedido {
  modo: 'melhor' | 'trechos';
  porDia: boolean;
  validadeMinutos: number;
}

export function dadosDoGrafico(series: SeriePreco[], { modo, porDia, validadeMinutos }: GraficoPedido) {
  if (modo === 'melhor')
    return { pontos: pontosDoMelhorPreco(series, porDia ? 0 : validadeMinutos), linhas: LINHA_DO_MELHOR };
  const trechos = maisBaratos(series).slice(0, TRECHOS_VISIVEIS);
  return {
    pontos: pontosDasSeries(trechos),
    linhas: trechos.map((s) => ({ chave: chaveSerie(s), rotulo: rotuloSerie(s) })),
  };
}

export const idDoCartao = (rotaId: number | string) => `rota-${rotaId}`;

/** Situação de uma rota para o resumo do topo, ou null quando não há nada a destacar. */
export function destaqueRota(r: RotaPassagem, series: SeriePreco[]): Destaque | null {
  const situacao = situacaoDaRota(r, series);
  if (!situacao) return null;
  const alvo = idDoCartao(r.id);
  if (situacao.tipo === 'alvo')
    return { alvo, nome: r.nome, situacao: `no alvo: ${brl(situacao.trecho.ultimo.preco)}`, tom: 'success' };
  return { alvo, nome: r.nome, situacao: `${Math.round(situacao.queda * 100)}% abaixo da média`, tom: 'info' };
}

export function resumoDaRota(series: SeriePreco[]) {
  const agora = melhorPrecoDeAgora(series);
  const menor = series.length ? series.reduce((a, b) => (b.minimo.preco < a.minimo.preco ? b : a)) : null;
  return { agora, menor, daMedia: agora ?? menor };
}

export const NOWRAP = { whiteSpace: 'nowrap' } as const;
