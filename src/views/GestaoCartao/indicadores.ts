import type { Analise } from '../../lib/financas/analise';
import { idxParaRef, nomeMes, rotuloMesAno } from '../../lib/financas/parcelas';
import type { ProximosMeses } from '../../lib/financas/proximosMeses';
import type { Tone } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';

type Orcamento = NonNullable<Analise['orcamento']>;

/** Tom do orçamento usado: estourou (acima de 100%), quase no limite (acima de 90%) ou folgado. */
export function tomDoOrcamento(orc: Orcamento | null): Tone {
  if (!orc) return 'neutral';
  if (orc.usadoPct > 1) return 'error';
  if (orc.usadoPct > 0.9) return 'warning';
  return 'success';
}

export function textoDoOrcamento(orc: Orcamento): string {
  const saldo =
    orc.restante >= 0
      ? `Restam ${formatCurrency(orc.restante, true)}`
      : `Excedeu ${formatCurrency(-orc.restante, true)}`;
  return orc.diasRestantes !== null ? `${saldo} · ${orc.diasRestantes} dias` : saldo;
}

/** Nome do mês anterior ao de referência (dezembro do ano anterior quando a referência é janeiro). */
export const nomeDoMesAnterior = (refIdx: number): string => nomeMes(idxParaRef(refIdx - 1).mes);

export function rodapeDasQuitadas(a: Pick<Analise, 'refIdx' | 'terminamEsteMes'>): string {
  const { qtd } = a.terminamEsteMes;
  if (qtd <= 0) return 'Nenhuma parcela termina este mês';
  return `${qtd} compra${qtd === 1 ? ' quitada' : 's quitadas'} · alívio a partir de ${nomeMes(idxParaRef(a.refIdx + 1).mes).toLowerCase()}`;
}

/** Quando o cartão fica sem parcelas, se nenhuma compra nova for feita. */
export function livreDeParcelas(d: ProximosMeses | null): { valor: string; rodape: string } {
  if (d?.livreDeParcelasIdx == null) return { valor: '—', rodape: 'sem parcelas futuras' };
  const ultimo = d.pontos.at(-1);
  return d.continuaDepois && ultimo
    ? { valor: `Após ${rotuloMesAno(ultimo.idx)}`, rodape: 'ainda há parcelas depois' }
    : { valor: rotuloMesAno(d.livreDeParcelasIdx), rodape: 'se não houver compras novas' };
}

/** Texto do filtro "Parcelas" que vai no PDF, quando a lista mostra só parte das transações. */
export function filtroDeUltimaParcela(soUltimas: boolean, ultimaParcela: string): string | null {
  if (!soUltimas) return null;
  return ultimaParcela === 'SIM' ? 'somente a última parcela' : 'sem as últimas parcelas';
}
