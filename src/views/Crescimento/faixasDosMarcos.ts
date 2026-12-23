import { dataCurta } from './formato';
import type { Crianca, FaixaMarcos, Marco, Marcos } from '../../types/crescimento';

export const SITUACAO_FAIXA = {
  PASSADA: 'já passou',
  ATUAL: 'fase atual',
  PROXIMA: 'próxima fase',
  FUTURA: '',
} as const;

const PORCENTO = 100;

const DEPOIS_DA_CADERNETA = 'Os marcos da caderneta vão até os 3 anos. ';

export function avisoDosMarcos(dados: Marcos): string {
  const atencao =
    dados.marcosAtencao > 0 ? ` Há ${dados.marcosAtencao} marco(s) de fases anteriores sem registro.` : '';
  const corrigida = dados.idadeCorrigida ? ' A fase segue a idade corrigida.' : '';
  const depois = dados.faixaAtualId === null ? DEPOIS_DA_CADERNETA : '';
  return `${depois}${dados.aviso}${atencao}${corrigida}`;
}

export function progressoDaFaixa(faixa: Pick<FaixaMarcos, 'atingidos' | 'total'>): number {
  if (faixa.total === 0) return 0;
  return (faixa.atingidos * PORCENTO) / faixa.total;
}

export function mostraBrincadeiras(faixa: Pick<FaixaMarcos, 'situacao'>): boolean {
  return faixa.situacao === 'ATUAL' || faixa.situacao === 'PROXIMA';
}

export function detalheDoAtingido(marco: Pick<Marco, 'idadeAoAtingir' | 'nota'>): string {
  const nota = marco.nota ? ` · ${marco.nota}` : '';
  const quando = marco.idadeAoAtingir === null ? ' · sem data' : ` · aos ${marco.idadeAoAtingir}`;
  return `${quando}${nota}`;
}

type DetalhesDoMarco = Pick<Marco, 'atingidoEm' | 'nota'>;

export const pedeConfirmacaoParaDesmarcar = (m: DetalhesDoMarco): boolean => m.atingidoEm !== null || m.nota !== null;

export function avisoAoDesmarcar(m: DetalhesDoMarco): string {
  if (m.atingidoEm === null) return 'A anotação sai junto.';
  const data = `A data (${dataCurta(m.atingidoEm)})`;
  return m.nota === null ? `${data} sai junto.` : `${data} e a anotação saem junto.`;
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

function somarMeses(iso: string, meses: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const alvo = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  return `${alvo.getUTCFullYear()}-${doisDigitos(alvo.getUTCMonth() + 1)}-${doisDigitos(Math.min(dia, ultimoDia))}`;
}

function somarDias(iso: string, dias: number): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia + dias)).toISOString().slice(0, 10);
}

export const correcaoDoPrematuro = (crianca: Pick<Crianca, 'idadeDias' | 'idadeCorrigidaDias'>): number =>
  crianca.idadeCorrigidaDias == null ? 0 : crianca.idadeDias - crianca.idadeCorrigidaDias;

export function dataAproximada(
  nascimento: string,
  faixa: Pick<FaixaMarcos, 'fimMeses'>,
  hoje: string,
  diasDeCorrecao = 0,
): string {
  const fimDaFase = somarDias(somarMeses(nascimento, faixa.fimMeses), diasDeCorrecao);
  return fimDaFase < hoje ? fimDaFase : hoje;
}

export const podeMarcarAFase = (f: Pick<FaixaMarcos, 'situacao' | 'atingidos' | 'total'>): boolean =>
  f.situacao === 'PASSADA' && f.atingidos < f.total;

export function ajudaDaData(data: string, aproximada: boolean): string | undefined {
  if (!data) return 'Informe uma data aproximada.';
  return aproximada ? 'Pode ser uma data aproximada.' : undefined;
}
