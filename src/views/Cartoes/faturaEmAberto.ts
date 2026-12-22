import { diaMes } from '../../lib/avisos/comum';
import { ultimoDiaDoMes } from '../../lib/financas/apoioDaVisao';
import { competenciaDe } from '../../lib/financas/dadosDoMes';
import { mesIdx } from '../../lib/financas/parcelas';
import type { Tone } from '../../styles/tokens';
import type { FaturaEmAberto } from '../../types/cartoes';
import { MONTHS_PT } from '../../utils/format';

export interface SituacaoNoCartao {
  texto: string;
  tom: Tone;
}

const MESES_DO_ANO = 12;

export function tituloDaFatura({ ano, mes }: FaturaEmAberto, hoje: string): string {
  const [anoDeHoje, mesDeHoje] = hoje.split('-').map(Number);
  const distancia = Math.abs(mesIdx({ ano, mes }) - mesIdx({ ano: anoDeHoje, mes: mesDeHoje }));
  const titulo = `Fatura de ${MONTHS_PT[mes - 1].toLowerCase()}`;
  return distancia < MESES_DO_ANO ? titulo : `${titulo} de ${ano}`;
}

export function situacaoDaFatura({ ano, mes, vencimento }: FaturaEmAberto, hoje: string): SituacaoNoCartao {
  if (vencimento === null) {
    const mesAcabou = ultimoDiaDoMes(competenciaDe(ano, mes)) < hoje;
    return mesAcabou ? { texto: 'Atrasada', tom: 'error' } : { texto: 'Sem vencimento', tom: 'neutral' };
  }
  if (vencimento < hoje) return { texto: `Atrasada: ${diaMes(vencimento)}`, tom: 'error' };
  if (vencimento === hoje) return { texto: 'Vence hoje', tom: 'warning' };
  return { texto: `Vence ${diaMes(vencimento)}`, tom: 'info' };
}
