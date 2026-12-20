import type { Parcela } from '../../types/financas';
import type { ProximosMeses } from '../financas/proximosMeses';
import { nomeLegivel, rotuloMesAno } from '../financas/parcelas';
import { composicaoDoMes, ehUltimaParcela } from '../financas/transacoes';
import { formatCurrency, formatDateBR } from '../../utils/format';
import { AMBAR, AMBAR_TEXTO, LILAS, LILAS_TEXTO, ROSA, VERDE_AGUA, VERDE_AGUA_TEXTO, type Rgb } from './coresDoPdf';

export interface Indicador {
  rotulo: string;
  valor: string;
  rodape: string;
  cor: Rgb;
}

const PASSOS_DO_EIXO = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000];
const LINHAS_DO_EIXO = 5;
const MIL = 1000;
const SEPARADOR = '   ·   ';

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const valorDaParcela = (p: Parcela) => Number(p.valorParcela) || 0;
export const somaDasParcelas = (ps: readonly Parcela[]) => ps.reduce((total, p) => total + valorDaParcela(p), 0);
export const rotuloCartao = (c: string) => (c && c.toUpperCase() !== 'TODOS' ? c : 'Todos');

export function compacto(v: number): string {
  if (Math.abs(v) < MIL) return String(Math.round(v));
  return `${(v / MIL).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k`;
}

export function passoDoEixo(max: number): number {
  return PASSOS_DO_EIXO.find((p) => max / p <= LINHAS_DO_EIXO) ?? Math.ceil(max / LINHAS_DO_EIXO);
}

export function textoLivreDeParcelas(p: ProximosMeses): string {
  if (p.livreDeParcelasIdx === null) return 'sem parcelas futuras';
  if (!p.continuaDepois) return `cartão livre de parcelas a partir de ${rotuloMesAno(p.livreDeParcelasIdx)}`;
  const ultimo = p.pontos.at(-1);
  return ultimo ? `ainda há parcelas após ${rotuloMesAno(ultimo.idx)}` : 'ainda há parcelas futuras';
}

export function resumoDosProximos(p: ProximosMeses): string {
  return [
    `Parcelas já assumidas: ${formatCurrency(p.comprometido)} em 12 meses`,
    `média de ${formatCurrency(p.media)}/mês`,
    textoLivreDeParcelas(p),
  ].join(SEPARADOR);
}

export function indicadoresDoMes(parcelas: readonly Parcela[]): Indicador[] {
  const comp = composicaoDoMes(parcelas);
  const ultimas = parcelas.filter(ehUltimaParcela);
  return [
    {
      rotulo: 'Total gasto no mês',
      valor: formatCurrency(comp.total),
      rodape: plural(parcelas.length, 'lançamento', 'lançamentos'),
      cor: ROSA,
    },
    {
      rotulo: 'À vista',
      valor: formatCurrency(comp.aVista),
      rodape: plural(comp.qtdAVista, 'compra', 'compras'),
      cor: VERDE_AGUA,
    },
    {
      rotulo: 'Parcelado',
      valor: formatCurrency(comp.parcelado),
      rodape: plural(comp.qtdParcelas, 'parcela', 'parcelas'),
      cor: LILAS,
    },
    {
      rotulo: 'Terminam este mês',
      valor: formatCurrency(somaDasParcelas(ultimas)),
      rodape: plural(ultimas.length, 'parcelamento', 'parcelamentos'),
      cor: AMBAR,
    },
  ];
}

export const celulaDaParcela = (p: Parcela) =>
  p.numeroTotalParcela > 1 ? `${p.numeroParcela}/${p.numeroTotalParcela}` : 'À vista';

export function linhaDaCompra(p: Parcela): string[] {
  return [
    formatDateBR(p.dataCompra),
    nomeLegivel(p.nomeCompra),
    celulaDaParcela(p),
    formatCurrency(valorDaParcela(p)),
    formatCurrency(Number(p.valorTotal) || 0),
  ];
}

export function corDaColunaParcela(p: Parcela): Rgb {
  if (p.numeroTotalParcela <= 1) return VERDE_AGUA_TEXTO;
  return ehUltimaParcela(p) ? AMBAR_TEXTO : LILAS_TEXTO;
}

export function nomeDoArquivo(ano: string, mes: string, pessoa: string): string {
  return `gastos-cartao-${ano}-${mes.padStart(2, '0')}-${pessoa}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9-]+/g, '-');
}

export function subtitulo(pessoa: string, cartao: string, agora: Date): string {
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return [
    `Pessoa: ${pessoa}`,
    `Cartão: ${rotuloCartao(cartao)}`,
    `Gerado em ${agora.toLocaleDateString('pt-BR')} às ${hora}`,
  ].join(SEPARADOR);
}
