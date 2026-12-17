import type { Conta, TipoConta } from '../../types/contas';
import { toCurrencyInput } from '../../utils/format';

export interface FormConta {
  tipo: TipoConta;
  descricao: string;
  categoriaId: string;
  pessoaId: string;
  valor: string;
  dia: string;
  inicio: string;
  fim: string;
  parcelaAtual: string;
  totalParcelas: string;
  juros: string;
  valorVariavel: boolean;
  debitoAutomatico: boolean;
}

/** Campos do formulário ao abrir: os da conta editada ou, na conta nova, a pessoa e o mês escolhidos na tela. */
export function formInicial(conta: Conta | null, pessoaId: number | undefined, competencia: string): FormConta {
  return {
    tipo: conta?.tipo ?? 'RECORRENTE',
    descricao: conta?.descricao ?? '',
    categoriaId: conta?.categoriaId ?? '',
    pessoaId: String(conta?.pessoaId ?? pessoaId ?? ''),
    valor: conta ? toCurrencyInput(conta.valor) : '',
    dia: conta ? String(conta.diaVencimento) : '10',
    inicio: conta?.competenciaInicio ?? competencia,
    fim: conta?.tipo === 'RECORRENTE' ? (conta.competenciaFim ?? '') : '',
    parcelaAtual: String(conta?.parcelaInicial ?? 1),
    totalParcelas: conta?.totalParcelas ? String(conta.totalParcelas) : '',
    juros: conta?.jurosMes ? String(conta.jurosMes).replace('.', ',') : '',
    valorVariavel: conta?.valorVariavel ?? false,
    debitoAutomatico: conta?.debitoAutomatico ?? false,
  };
}
