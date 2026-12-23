import { fipeAtrasada, textoDosMeses, type VariacaoFipe } from '../../lib/veiculos/historicoFipe';
import { formatCurrency } from '../../utils/format';

export function tituloDaVariacao(variacao: VariacaoFipe | null): string {
  return variacao ? `Variação em ${textoDosMeses(variacao.meses)}` : 'Variação';
}

export function rodapeDaVariacao({ meses, diferenca, mediaMensal }: VariacaoFipe): string {
  if (diferenca === 0) return 'mesmo valor no período';
  const total = `${diferenca < 0 ? 'perdeu' : 'ganhou'} ${formatCurrency(Math.abs(diferenca), true)}`;
  return meses === 1 ? total : `${total} · ${formatCurrency(Math.abs(mediaMensal), true)} por mês`;
}

export function avisoDeAtraso(mesReferencia: string | null, hoje: string): string | null {
  return fipeAtrasada(mesReferencia, hoje) ? `Valor de ${mesReferencia}: a consulta à FIPE está atrasada.` : null;
}

export function textoDaFicha(observacoes: string | null, camposPreenchidos: number): string | null {
  if (observacoes) return observacoes;
  return camposPreenchidos === 0 ? 'Ficha técnica não preenchida.' : null;
}

export function rodapeDoHistorico(meses: number): string {
  return `${textoDosMeses(meses)} de histórico`;
}

export function rodapeDoValor(mesReferencia: string | null): string {
  return mesReferencia ? `referência ${mesReferencia}` : 'sem consulta ainda';
}

export function mensagemDoSalvo(apelido: string, edicao: boolean): string {
  return edicao ? `"${apelido}" salvo.` : `"${apelido}" cadastrado. A FIPE é consultada todo dia.`;
}
