import type { Crianca, Familia, Indicador } from '../../types/crescimento';

export type Aba = 'inicio' | 'album' | 'diario' | 'curvas' | 'marcos' | 'vacinas' | 'consultas' | 'exames';

export const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'inicio', rotulo: 'Início' },
  { id: 'album', rotulo: 'Álbum' },
  { id: 'diario', rotulo: 'Diário' },
  { id: 'curvas', rotulo: 'Curvas' },
  { id: 'marcos', rotulo: 'Marcos' },
  { id: 'vacinas', rotulo: 'Vacinas' },
  { id: 'consultas', rotulo: 'Consultas' },
  { id: 'exames', rotulo: 'Exames' },
];

export interface DadosDoCrescimento {
  familias: Familia[];
  criancas: Crianca[];
}

export const abaDaUrl = (valor: string | null): Aba => ABAS.find((a) => a.id === valor)?.id ?? 'inicio';

const INDICADORES: Indicador[] = ['PESO', 'COMPRIMENTO', 'PERIMETRO'];

export const indicadorDaUrl = (valor: string | null): Indicador =>
  INDICADORES.find((indicador) => indicador === valor) ?? 'PESO';

interface TelaDaAba {
  aba: Aba;
  criancaId?: string;
}

export function parametrosDaAba(
  atuais: URLSearchParams,
  atual: TelaDaAba,
  destino: TelaDaAba & { medida?: Indicador },
): URLSearchParams {
  const p = new URLSearchParams(atuais);
  const mesmaTela = atual.aba === destino.aba && atual.criancaId === destino.criancaId;
  if (destino.criancaId) p.set('c', destino.criancaId);
  p.set('aba', destino.aba);
  if (destino.medida) p.set('medida', destino.medida);
  else if (!mesmaTela) p.delete('medida');
  return p;
}

export const criancaEscolhida = (criancas: Crianca[], id: string | null): Crianca | null =>
  criancas.find((c) => c.id === id) ?? criancas[0] ?? null;

export const familiaDaCrianca = (familias: Familia[], crianca: Crianca | null): Familia | null =>
  familias.find((f) => f.id === crianca?.familiaId) ?? familias[0] ?? null;

export function idadeNoTitulo(crianca: Crianca): string {
  const corrigida = crianca.prematuro && crianca.idadeCorrigidaDias != null;
  return corrigida ? `${crianca.idade} · prematuro (curvas e marcos pela idade corrigida)` : crianca.idade;
}

export function comCriancasDaFamilia(
  dados: DadosDoCrescimento | null,
  familiaId: string,
  lista: Crianca[],
): DadosDoCrescimento | null {
  if (!dados) return dados;
  return { ...dados, criancas: [...dados.criancas.filter((c) => c.familiaId !== familiaId), ...lista] };
}

export function comCrianca(dados: DadosDoCrescimento | null, crianca: Crianca): DadosDoCrescimento | null {
  if (!dados) return dados;
  return { ...dados, criancas: [...dados.criancas.filter((c) => c.id !== crianca.id), crianca] };
}

export function comFamilia(dados: DadosDoCrescimento | null, familia: Familia): DadosDoCrescimento | null {
  if (!dados) return dados;
  return { ...dados, familias: dados.familias.map((f) => (f.id === familia.id ? familia : f)) };
}
