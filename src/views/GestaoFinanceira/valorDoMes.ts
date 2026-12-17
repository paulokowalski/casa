import { parseCurrency } from '../../utils/format';

/**
 * O que fazer quando a pessoa sai do campo de um valor do mês (renda aqui, orçamento na Gestão de Cartão):
 * - `nada`: o valor não mudou e é o do próprio mês ou o do cadastro;
 * - `manterCadastro`: apagou o campo, mas o mês já usa o valor do cadastro (não há o que remover);
 * - `salvar`: grava o valor (nulo remove o do mês). Valor herdado do mês anterior é gravado mesmo igual.
 */
export type DecisaoValorDoMes =
  { tipo: 'nada' } | { tipo: 'manterCadastro' } | { tipo: 'salvar'; valor: number | null };

export function decidirValorDoMes(
  texto: string,
  atual: { valor: number | null; herdado: boolean; doCadastro: boolean },
): DecisaoValorDoMes {
  const digitado = parseCurrency(texto);
  const valor = digitado > 0 ? digitado : null;
  if (valor === atual.valor && !atual.herdado) return { tipo: 'nada' };
  if (valor === null && atual.doCadastro) return { tipo: 'manterCadastro' };
  return { tipo: 'salvar', valor };
}
