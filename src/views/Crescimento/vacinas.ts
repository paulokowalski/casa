import { dataCurta } from './formato';
import type { Dose, GrupoVacinas, SituacaoVacina, VacinaExtra } from '../../types/crescimento';

export type Edicao = { tipo: 'dose'; dose: Dose } | { tipo: 'extra'; extra: VacinaExtra | null };

export type AcaoDaDose = 'editar' | 'registrar' | 'nenhuma';

export interface FormVacina {
  nome: string;
  data: string;
  lote: string;
  local: string;
}

const SITUACOES_SEM_SELO: SituacaoVacina[] = ['APLICADA', 'FUTURA'];

export function ultimoLocalUsado(grupos: GrupoVacinas[]): string {
  const dosesComLocal = grupos.flatMap((g) => g.doses).filter((d) => d.local && d.aplicadaEm);
  const maisRecente = [...dosesComLocal].sort((a, b) => (b.aplicadaEm ?? '').localeCompare(a.aplicadaEm ?? ''))[0];
  return maisRecente?.local ?? '';
}

export function legendaDaDose(dose: Dose): string {
  const partes = [
    dose.dose,
    dose.aplicadaEm && dataCurta(dose.aplicadaEm),
    dose.local,
    dose.dataLimite && !dose.aplicadaEm && `até ${dataCurta(dose.dataLimite)}`,
  ];
  return partes.filter(Boolean).join(' · ');
}

export const mostraSituacao = (situacao: SituacaoVacina): boolean => !SITUACOES_SEM_SELO.includes(situacao);

export function acaoDaDose(dose: Dose, podeEditar: boolean): AcaoDaDose {
  if (!podeEditar) return 'nenhuma';
  if (dose.aplicadaEm) return 'editar';
  return dose.situacao === 'FUTURA' ? 'nenhuma' : 'registrar';
}

export const tituloDaEdicao = (edicao: Edicao | null): string =>
  edicao?.tipo === 'dose' ? `${edicao.dose.vacina} · ${edicao.dose.dose}` : 'Outra vacina';

export const edicaoJaRegistrada = (edicao: Edicao | null): boolean =>
  edicao?.tipo === 'dose' ? Boolean(edicao.dose.aplicadaEm) : Boolean(edicao?.extra);

export function formDaEdicao(edicao: Edicao, ultimoLocal: string, hoje: string): FormVacina {
  const registro = edicao.tipo === 'dose' ? edicao.dose : edicao.extra;
  return {
    nome: edicao.tipo === 'extra' ? (edicao.extra?.nome ?? '') : '',
    data: registro?.aplicadaEm ?? hoje,
    lote: registro?.lote ?? '',
    local: registro?.local ?? ultimoLocal,
  };
}
