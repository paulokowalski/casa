import type { Conta, ContaInput, TipoConta } from '../../types/contas';
import { mesIdx, rotuloMesLongo } from '../../lib/financas/parcelas';
import { formatCurrency, parseCurrency, toCurrencyInput } from '../../utils/format';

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

export type MudarCampo = <K extends keyof FormConta>(campo: K, valor: FormConta[K]) => void;

export interface ResumoDaConta {
  titulo: string;
  texto: string;
}

export type ContaValidada = { erro: string } | { dados: ContaInput };

const DIA_MINIMO = 1;
const DIA_MAXIMO = 31;

export const indiceDaCompetencia = (competencia: string) =>
  mesIdx({ ano: Number(competencia.slice(0, 4)), mes: Number(competencia.slice(5, 7)) });

const mesPorExtenso = (indice: number) => rotuloMesLongo(indice).toLowerCase();

function parcelasDoForm(f: FormConta) {
  const parcelaAtual = Number(f.parcelaAtual) || 1;
  const total = Number(f.totalParcelas) || 0;
  return { parcelaAtual, total, quantidade: Math.max(0, total - parcelaAtual + 1) };
}

const parcelasFecham = ({ parcelaAtual, total }: ReturnType<typeof parcelasDoForm>) =>
  total >= 1 && parcelaAtual >= 1 && parcelaAtual <= total;

function resumoDaParcelada(f: FormConta, inicio: number): ResumoDaConta | null {
  const parcelas = parcelasDoForm(f);
  if (!parcelasFecham(parcelas)) return null;
  const { parcelaAtual, total, quantidade } = parcelas;
  const valor = parseCurrency(f.valor);
  const totalEmReais = valor > 0 ? ` · total de ${formatCurrency(valor * quantidade)}` : '';
  const jaPagas = parcelaAtual > 1 ? ` · as ${parcelaAtual - 1} já pagas não entram nos meses anteriores` : '';
  return {
    titulo: `Serão lançadas ${quantidade} parcela${quantidade === 1 ? '' : 's'}, de ${mesPorExtenso(inicio)} a ${mesPorExtenso(inicio + quantidade - 1)}`,
    texto: `Parcelas ${parcelaAtual} a ${total}${totalEmReais}${jaPagas}.`,
  };
}

function resumoDaRecorrente(f: FormConta, inicio: number): ResumoDaConta {
  if (f.fim) {
    return {
      titulo: `Lançada todo mês, de ${mesPorExtenso(inicio)} a ${mesPorExtenso(indiceDaCompetencia(f.fim))}`,
      texto: 'Depois do último mês ela some da lista.',
    };
  }
  return {
    titulo: 'Lançada todo mês, sem data para acabar',
    texto: `Aparece em todos os meses a partir de ${mesPorExtenso(inicio)}. Para encerrar, informe o último mês ou exclua a conta.`,
  };
}

export function resumoDaConta(f: FormConta): ResumoDaConta | null {
  if (!f.inicio) return null;
  const inicio = indiceDaCompetencia(f.inicio);
  switch (f.tipo) {
    case 'PARCELADA':
      return resumoDaParcelada(f, inicio);
    case 'RECORRENTE':
      return resumoDaRecorrente(f, inicio);
    case 'UNICA':
      return {
        titulo: `Lançada só em ${mesPorExtenso(inicio)}`,
        texto: 'Entra no total do mês e na lista de contas a pagar.',
      };
  }
}

export function validarConta(f: FormConta): ContaValidada {
  const valor = parseCurrency(f.valor);
  const parcelas = parcelasDoForm(f);
  const ehParcelada = f.tipo === 'PARCELADA';
  if (!f.descricao.trim()) return { erro: 'Informe a descrição.' };
  if (!(valor > 0)) return { erro: 'Informe o valor.' };
  if (!f.pessoaId) return { erro: 'Selecione a pessoa.' };
  if (ehParcelada && !parcelasFecham(parcelas)) return { erro: 'Confira a parcela atual e o total de parcelas.' };

  const juros = f.juros ? Number(f.juros.replace(',', '.')) : null;
  return {
    dados: {
      pessoaId: Number(f.pessoaId),
      categoriaId: f.categoriaId || null,
      descricao: f.descricao.trim(),
      tipo: f.tipo,
      valor,
      diaVencimento: Math.min(DIA_MAXIMO, Math.max(DIA_MINIMO, Number(f.dia) || DIA_MINIMO)),
      competenciaInicio: f.inicio,
      competenciaFim: f.tipo === 'RECORRENTE' && f.fim ? f.fim : null,
      parcelaInicial: ehParcelada ? parcelas.parcelaAtual : null,
      totalParcelas: ehParcelada ? parcelas.total : null,
      jurosMes: ehParcelada && juros && juros > 0 ? juros : null,
      valorVariavel: f.valorVariavel,
      debitoAutomatico: f.debitoAutomatico,
    },
  };
}
