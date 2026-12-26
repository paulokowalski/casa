import type { CompraPreco, CompraPrecoInput, OfertaPreco, ProdutoMonitorado } from '../../types/precos';
import { erroDoValorPago } from '../../lib/compras';
import { brl, maisBaratoQueOPago, precoNaHora } from '../../lib/precos';
import { toCurrencyInput } from '../../utils/format';
import { reais } from '../../utils/numeroDigitado';
import { diaMes } from '../../lib/avisos/comum';
import { somarDias } from '../Agenda/calendario';

export interface FormCompra {
  valor: string;
  loja: string;
  compradoEm: string;
}

export const DIAS_DE_VIGIA = 7;

const umAnoAntes = (dia: string) => `${Number(dia.slice(0, 4)) - 1}${dia.slice(4)}`;

export function dadosDaOferta(produto: ProdutoMonitorado, oferta: OfertaPreco | undefined, hoje: string): FormCompra {
  if (!oferta || !produto.resumo?.recente) return { valor: '', loja: '', compradoEm: hoje };
  return { valor: toCurrencyInput(precoNaHora(oferta)), loja: oferta.loja ?? oferta.fonte, compradoEm: hoje };
}

export const dadosDaCompra = ({ valorPago, loja, compradoEm }: CompraPreco): FormCompra => ({
  valor: toCurrencyInput(valorPago),
  loja: loja ?? '',
  compradoEm,
});

export function errosDaCompra(
  form: FormCompra,
  hoje: string,
  diaSalvo?: string,
): Partial<Record<keyof FormCompra, string>> {
  const erros: Partial<Record<keyof FormCompra, string>> = {};
  const valor = erroDoValorPago(form.valor);
  if (valor) erros.valor = valor;
  if (form.compradoEm === diaSalvo) return erros;
  if (form.compradoEm > hoje) erros.compradoEm = 'Não pode ser depois de hoje';
  if (form.compradoEm && form.compradoEm < umAnoAntes(hoje)) erros.compradoEm = 'Confira o ano';
  return erros;
}

export const compraCompleta = (form: FormCompra): boolean => form.compradoEm !== '' && reais(form.valor) !== null;

export const paraCompraInput = (form: FormCompra): CompraPrecoInput => ({
  valorPago: reais(form.valor) ?? 0,
  loja: form.loja.trim() || null,
  compradoEm: form.compradoEm,
});

export function fimDaVigia(compradoEm: string, hoje: string): string | null {
  if (!compradoEm) return null;
  const fim = somarDias(compradoEm, DIAS_DE_VIGIA);
  return fim >= hoje ? fim : null;
}

export const vigiandoAte = ({ vigiarAte }: Pick<CompraPreco, 'vigiarAte'>, hoje: string): string | null =>
  vigiarAte && vigiarAte >= hoje ? `Vigiando até ${diaMes(vigiarAte)}` : null;

export function textoDaVigia(produto: ProdutoMonitorado): string | null {
  if (!produto.vigia) return null;
  const { valorPago, ate } = produto.vigia;
  const comprado = `Comprado por ${brl(valorPago)}, vigiando até ${diaMes(ate)}.`;
  const oferta = maisBaratoQueOPago(produto);
  if (!oferta) return comprado;
  const agora = precoNaHora(oferta);
  const diferenca = brl(Math.round((valorPago - agora) * 100) / 100);
  return `${comprado} Agora está ${diferenca} mais barato: ${brl(agora)} em ${oferta.loja ?? oferta.fonte}.`;
}

export const avisoDaNova = ({ produto, vigiarAte }: CompraPreco): string =>
  vigiarAte
    ? `Compra registrada. "${produto}" continua sendo buscado até ${diaMes(vigiarAte)}.`
    : `Compra registrada. "${produto}" foi pausado.`;

export const avisoDaEdicao = (antes: CompraPreco, depois: CompraPreco, hoje: string): string =>
  vigiandoAte(antes, hoje) && !depois.vigiarAte
    ? `Compra atualizada. O prazo da vigia já passou e "${depois.produto}" foi pausado.`
    : 'Compra atualizada.';
