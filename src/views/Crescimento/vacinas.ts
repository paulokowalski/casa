import { dataCurta, dataLonga, diaDoMes } from './formato';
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

function motivoDaData(dose: Dose): string | null {
  if (!dose.explicacao || dose.aplicadaEm || dose.aguardaAnterior) return dose.explicacao;
  return `${dataCurta(dose.dataPrevista)}, ${dose.explicacao}`;
}

export function legendaDaDose(dose: Dose): string {
  const partes = [
    dose.dose,
    dose.aplicadaEm && dataCurta(dose.aplicadaEm),
    dose.local,
    motivoDaData(dose),
    dose.dataLimite && !dose.aplicadaEm && dose.situacao !== 'FUTURA' && `até ${dataCurta(dose.dataLimite)}`,
  ];
  return partes.filter(Boolean).join(' · ');
}

export const mostraSituacao = (situacao: SituacaoVacina): boolean => !SITUACOES_SEM_SELO.includes(situacao);

export function acaoDaDose(dose: Dose, podeEditar: boolean, hoje: string): AcaoDaDose {
  if (!podeEditar) return 'nenhuma';
  if (dose.aplicadaEm) return dose.explicacao ? 'nenhuma' : 'editar';
  const naIdade = dose.aguardaAnterior && dose.dataPrevista <= hoje;
  return dose.situacao === 'FUTURA' && !naIdade ? 'nenhuma' : 'registrar';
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

const umAnoDepois = (iso: string): string => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;

export function proximaVacina(grupos: GrupoVacinas[], hoje: string): string | null {
  const comData = grupos
    .flatMap((g) => g.doses)
    .filter((d) => (d.situacao === 'PROXIMA' || d.situacao === 'FUTURA') && !d.aguardaAnterior);
  if (comData.length === 0) return null;
  const data = comData.map((d) => d.dataPrevista).reduce((a, b) => (a < b ? a : b));
  const doDia = comData.filter((d) => d.dataPrevista === data);
  const oQue = doDia.length === 1 ? doDia[0].vacina : `${doDia.length} vacinas`;
  const quando = data < umAnoDepois(hoje) ? diaDoMes(data) : dataLonga(data);
  return `Próxima: ${oQue} em ${quando}`;
}
