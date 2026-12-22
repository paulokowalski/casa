import { plural } from '../../lib/financas/extratoParcelas';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import type { Tone } from '../../styles/tokens';
import type { AntecipacaoInput, ExtratoFinanciamento, ParcelaDoExtrato } from '../../types/contas';
import { formatCurrency, formatDateBR, parseCurrency } from '../../utils/format';

export function totaisDosFinanciamentos(lista: readonly Financiamento[]): { saldo: number; porMes: number } {
  return {
    saldo: lista.reduce((a, f) => a + f.saldo, 0),
    porMes: lista.reduce((a, f) => a + f.valor, 0),
  };
}

/** Andamento do cartão de um financiamento: as antecipadas contam como já pagas. */
export function andamentoDoFinanciamento(
  f: Financiamento,
  parcelasAtrasadas: number,
): {
  termina: boolean;
  pct: number;
  tom: Tone;
  rotulo: string;
  parcelas: string;
} {
  const termina = f.restantes === 0;
  const pct = (f.parcela + f.antecipadas) / f.total;
  const parcelas =
    `Parcela ${f.parcela} de ${f.total}` +
    (f.antecipadas > 0 ? ` · ${f.antecipadas} antecipada${f.antecipadas === 1 ? '' : 's'}` : '') +
    (f.ultima < f.total - f.antecipadas ? ` · encerrada na ${f.ultima}ª` : '');
  if (parcelasAtrasadas > 0) {
    const rotulo = `${plural(parcelasAtrasadas, 'parcela')} ${parcelasAtrasadas === 1 ? 'atrasada' : 'atrasadas'}`;
    return { termina, pct, tom: 'error', rotulo, parcelas };
  }
  if (termina) return { termina, pct, tom: 'success', rotulo: 'Termina agora', parcelas };
  if (pct >= 0.5) return { termina, pct, tom: 'brand', rotulo: 'Mais da metade', parcelas };
  return { termina, pct, tom: 'neutral', rotulo: 'Em dia', parcelas };
}

export type ResultadoAntecipacao = { ok: true; dados: AntecipacaoInput } | { ok: false; erro: string };

/** Quantidade de parcelas a antecipar, quando é um número de 1 até o máximo permitido. */
export function quantidadeValida(quantidade: string, maximo: number): number | null {
  const n = Math.floor(Number(quantidade));
  return Number.isFinite(n) && n >= 1 && n <= maximo ? n : null;
}

export function validarAntecipacao(
  quantidade: string,
  valorPago: string,
  data: string,
  maximo: number,
): ResultadoAntecipacao {
  const n = quantidadeValida(quantidade, maximo);
  if (n === null) return { ok: false, erro: `Informe de 1 a ${maximo} parcelas.` };
  const valor = valorPago.trim() ? parseCurrency(valorPago) : null;
  if (valor !== null && !(valor > 0)) return { ok: false, erro: 'O valor pago precisa ser maior que zero.' };
  if (!data) return { ok: false, erro: 'Informe o dia do pagamento.' };
  return { ok: true, dados: { parcelas: n, valorPago: valor, dataPagamento: data } };
}

/** As últimas n parcelas que a antecipação dá baixa, de trás para frente, com os meses e o valor cheio. */
export function faixaDaAntecipacao(f: Financiamento, n: number): string {
  return `Parcelas ${f.ultima - n + 1} a ${f.ultima} (${rotuloMesLongo(f.fimIdx - n + 1).toLowerCase()} a ${rotuloMesLongo(f.fimIdx).toLowerCase()}) · ${formatCurrency(n * f.valor)} no valor cheio`;
}

export function quandoDaParcela(p: ParcelaDoExtrato): string {
  if (p.dataPagamento) return `pago em ${formatDateBR(p.dataPagamento)}`;
  if (p.situacao === 'ANTES_DO_CADASTRO') return 'antes do cadastro';
  if (p.situacao === 'ANTECIPADA') return `vencia em ${formatDateBR(p.vencimento)}`;
  if (p.situacao === 'ENCERRADA') return 'não é mais cobrada';
  return `vence em ${formatDateBR(p.vencimento)}`;
}

/** "Falta pagar" do extrato: atrasadas mais a vencer. */
export function faltaPagar(r: ExtratoFinanciamento['resumo']): { valor: number; detalhe: string } {
  return {
    valor: r.valorAtrasado + r.valorAVencer,
    detalhe:
      r.atrasadas > 0
        ? `${plural(r.aVencer + r.atrasadas, 'parcela')} · ${plural(r.atrasadas, 'atrasada')}`
        : plural(r.aVencer, 'parcela'),
  };
}
