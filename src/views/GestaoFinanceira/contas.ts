import type { FaixaRegra, LinhaConta, VisaoMensal } from '../../lib/financas/visaoMensal';
import { formatCurrency, formatDateBR } from '../../utils/format';
import type { Tone } from '../../styles/tokens';

export type FiltroContas = 'todas' | 'pagar' | 'pagas' | 'recorrentes' | 'parceladas';

export function filtrarContas(linhas: readonly LinhaConta[], filtro: FiltroContas): LinhaConta[] {
  return linhas.filter((l) => {
    if (filtro === 'pagar') return !l.paga;
    if (filtro === 'pagas') return l.paga;
    if (filtro === 'recorrentes') return l.tipo === 'RECORRENTE';
    if (filtro === 'parceladas') return l.tipo === 'PARCELADA';
    return true;
  });
}

export function situacaoDaLinha(l: LinhaConta): { texto: string; tom: Tone } {
  switch (l.situacao) {
    case 'paga':
      return { texto: 'Paga', tom: 'success' };
    case 'atrasada':
      return { texto: `Atrasada ${-(l.diasParaVencer ?? 0)} dia${l.diasParaVencer === -1 ? '' : 's'}`, tom: 'error' };
    case 'hoje':
      return { texto: 'Vence hoje', tom: 'warning' };
    case 'breve':
      return { texto: `Vence em ${l.diasParaVencer} dia${l.diasParaVencer === 1 ? '' : 's'}`, tom: 'warning' };
    case 'cartao':
      return { texto: 'A pagar', tom: 'neutral' };
    default:
      return { texto: 'Pendente', tom: 'neutral' };
  }
}

/** Meio ponto de folga: a tela mostra % sem casas, então 19,6% aparece como "20%" e precisa contar como 20%. */
const FOLGA = 0.005;

/** Faixa da regra 50/30/20 dentro da meta: a sobra precisa chegar na meta; os gastos, não passar dela. */
export const dentroDaMeta = (r: FaixaRegra): boolean =>
  r.acimaEhBom ? r.pct >= r.meta - FOLGA : r.pct <= r.meta + FOLGA;

/** Tom da sobra do mês em fração da renda: meta de 20%, atenção abaixo dela e alerta abaixo de 10%. */
export const tomDaSobra = (pct: number): Tone =>
  pct >= 0.2 - FOLGA ? 'success' : pct >= 0.1 - FOLGA ? 'warning' : 'error';

export function filtrosDasContas(linhas: readonly LinhaConta[]): { id: FiltroContas; rotulo: string }[] {
  const pagas = linhas.filter((l) => l.paga).length;
  return [
    { id: 'todas', rotulo: 'Todas' },
    { id: 'pagar', rotulo: `A pagar (${linhas.length - pagas})` },
    { id: 'pagas', rotulo: `Pagas (${pagas})` },
    { id: 'recorrentes', rotulo: 'Todo mês' },
    { id: 'parceladas', rotulo: 'Parceladas' },
  ];
}

export function subtituloDasContas(
  visao: Pick<VisaoMensal, 'qtdContas' | 'cartaoMes' | 'aPagar'> | null,
): string | undefined {
  if (!visao) return undefined;
  const contas = `${visao.qtdContas} conta${visao.qtdContas === 1 ? '' : 's'}`;
  const cartao = visao.cartaoMes > 0 ? ' + fatura do cartão' : '';
  return `${contas}${cartao} · ${formatCurrency(visao.aPagar)} a pagar`;
}

export function vencimentoCurto(vencimento: string | null): string {
  return vencimento ? formatDateBR(vencimento).slice(0, 5) : '—';
}
