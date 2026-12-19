import type { FaixaMarcos, Marco, Marcos } from '../../types/crescimento';

export const SITUACAO_FAIXA = {
  PASSADA: 'já passou',
  ATUAL: 'fase atual',
  PROXIMA: 'próxima fase',
  FUTURA: '',
} as const;

const PORCENTO = 100;

export function avisoDosMarcos(dados: Marcos): string {
  const atencao =
    dados.marcosAtencao > 0 ? ` Há ${dados.marcosAtencao} marco(s) de fases anteriores sem registro.` : '';
  const corrigida = dados.idadeCorrigida ? ' A fase segue a idade corrigida.' : '';
  return `${dados.aviso}${atencao}${corrigida}`;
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
  return ` · aos ${marco.idadeAoAtingir ?? ''}${nota}`;
}
