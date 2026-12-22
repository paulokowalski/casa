import { soma } from '../../lib/financas/apoioDaVisao';
import type { Pendencia } from '../../lib/financas/pendencias';
import type { Competencia } from '../../types/contas';
import { MONTHS_PT, capitalize, formatCurrencyCurto } from '../../utils/format';

export interface GrupoDeAtrasados {
  competencia: Competencia;
  titulo: string;
  itens: Pendencia[];
}

export interface ResultadoDaMarcacao {
  marcadas: number;
  falharam: number;
}

type Marcar = (p: Pendencia, paga: boolean, dataPagamento?: string) => Promise<void>;

const totalDe = (atrasadas: Pendencia[]) => formatCurrencyCurto(soma(atrasadas.map((p) => p.valor)));

function tituloDoMes(competencia: Competencia): string {
  const [ano, mes] = competencia.split('-').map(Number);
  return `${capitalize(MONTHS_PT[mes - 1])} de ${ano}`;
}

export function agruparPorMes(atrasadas: Pendencia[]): GrupoDeAtrasados[] {
  return [...new Set(atrasadas.map((p) => p.competencia))].sort().map((competencia) => ({
    competencia,
    titulo: tituloDoMes(competencia),
    itens: atrasadas.filter((p) => p.competencia === competencia),
  }));
}

export async function marcarTodas(atrasadas: Pendencia[], marcar: Marcar): Promise<ResultadoDaMarcacao> {
  let marcadas = 0;
  for (const p of atrasadas) {
    const salvou = await marcar(p, true, p.vencimento).then(
      () => true,
      () => false,
    );
    if (salvou) marcadas++;
  }
  return { marcadas, falharam: atrasadas.length - marcadas };
}

export const resumoDosAtrasados = (atrasadas: Pendencia[]) =>
  `${atrasadas.length} ${atrasadas.length === 1 ? 'atrasada' : 'atrasadas'}: ${totalDe(atrasadas)}`;

export const perguntaDeMarcarTodas = (atrasadas: Pendencia[]) =>
  `Marcar ${atrasadas.length} contas e faturas (${totalDe(atrasadas)}) como pagas? A data do pagamento será o vencimento de cada uma.`;

export function resultadoDaMarcacao({ marcadas, falharam }: ResultadoDaMarcacao): string {
  if (falharam === 0) return marcadas === 1 ? '1 marcada como paga.' : `${marcadas} marcadas como pagas.`;
  const salvas = marcadas === 0 ? '' : `${marcadas} ${marcadas === 1 ? 'marcada' : 'marcadas'}. `;
  return `${salvas}${falharam} ${falharam === 1 ? 'não foi salva' : 'não foram salvas'}: tente de novo.`;
}

export const parcelasAtrasadasDe = (contaId: string, atrasadas: Pendencia[]): number =>
  atrasadas.filter((p) => 'contaId' in p.alvo && p.alvo.contaId === contaId).length;
