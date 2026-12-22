import type { CompraInput, Item, Parcela, TipoDeLancamento } from '../../types/financas';
import { parseCurrency, toCurrencyInput } from '../../utils/format';
import { ehObjeto } from '../../utils/chaves';
import {
  lerCancelamento,
  nomeComCancelamento,
  nomeSemMarcacao,
  parcelasVencidasAte,
  type InfoCancelamento,
} from './parcelas';
import { calcularPrimeiraFatura, rotuloDaFatura, type DiasDoCartao } from './primeiraFatura';

export type AbaTransacao = 'dados' | 'cancelar';

export type ModoDaCompra = 'nova' | 'edicao';

export type OrigemDaFatura = 'guardada' | 'calculada' | 'escolhida';

export interface DadosDaCompra {
  produto: string;
  valor: string;
  data: string;
  numeroParcelas: number;
  pessoas: string[];
  tipoId: string;
  categoriaId: string;
  fatura: string;
  origemDaFatura: OrigemDaFatura;
}

export interface UltimaCompra {
  tipoId?: string;
  categoriaId?: string;
}

const CHAVE_DA_ULTIMA = 'casa.novaTransacao';
const MAXIMO_DE_PARCELAS = 48;
const ERRO_SEM_CARTAO = 'Não foi possível identificar o cartão desta compra. Ajuste na aba "Dados da compra".';
const ERRO_SEM_CATEGORIA = 'Escolha a categoria da compra na aba "Dados da compra".';

export const PARCELAS_POSSIVEIS = Array.from({ length: MAXIMO_DE_PARCELAS }, (_, i) => i + 1);

export function resolverId(valor: string | undefined, itens: Item[]): string {
  if (!valor) return '';
  const alvo = valor.toUpperCase();
  return itens.find((i) => i.codigo === valor || i.descricao?.toUpperCase() === alvo)?.codigo ?? '';
}

export function lerUltima(armazenamento: Pick<Storage, 'getItem'>): UltimaCompra {
  try {
    const guardada: unknown = JSON.parse(armazenamento.getItem(CHAVE_DA_ULTIMA) ?? '{}');
    if (!ehObjeto(guardada)) return {};
    const texto = (chave: keyof UltimaCompra) => {
      const valor = guardada[chave];
      return typeof valor === 'string' ? { [chave]: valor } : {};
    };
    return { ...texto('tipoId'), ...texto('categoriaId') };
  } catch {
    return {};
  }
}

export function guardarUltima(armazenamento: Pick<Storage, 'setItem'>, tipoId: string, categoriaId: string) {
  try {
    armazenamento.setItem(CHAVE_DA_ULTIMA, JSON.stringify({ tipoId, categoriaId }));
  } catch {
    return;
  }
}

export function dadosDaParcela(
  parcela: Parcela,
  nomesDasPessoas: string[],
  tiposLancamento: Item[],
  categorias: Item[],
  hoje: string,
): DadosDaCompra {
  const nomeDaPessoa = parcela.nomePessoa.toUpperCase();
  const pessoa = nomesDasPessoas.find((nome) => nome.toUpperCase() === nomeDaPessoa) ?? parcela.nomePessoa;
  return {
    produto: nomeSemMarcacao(parcela.nomeCompra),
    valor: toCurrencyInput(Number(parcela.valorTotal) || 0),
    data: parcela.dataCompra || hoje,
    numeroParcelas: parcela.numeroTotalParcela || 1,
    pessoas: [pessoa],
    tipoId: resolverId(parcela.nomeCartao, tiposLancamento),
    categoriaId: resolverId(parcela.categoria, categorias),
    fatura: parcela.primeiraFatura,
    origemDaFatura: 'guardada',
  };
}

interface CompraNova {
  pessoa: string;
  hoje: string;
  cartaoPadrao: string | undefined;
  ultima: UltimaCompra;
  tiposLancamento: TipoDeLancamento[];
  categorias: Item[];
}

export function dadosDeCompraNova({
  pessoa,
  hoje,
  cartaoPadrao,
  ultima,
  tiposLancamento,
  categorias,
}: CompraNova): DadosDaCompra {
  const tipoId = resolverId(cartaoPadrao, tiposLancamento) || resolverId(ultima.tipoId, tiposLancamento);
  return {
    produto: '',
    valor: '',
    data: hoje,
    numeroParcelas: 1,
    pessoas: [pessoa],
    tipoId,
    categoriaId: resolverId(ultima.categoriaId, categorias),
    fatura: calcularPrimeiraFatura(hoje, cartaoDaCompra(tipoId, tiposLancamento)) ?? '',
    origemDaFatura: 'calculada',
  };
}

export const cartaoDaCompra = (tipoId: string, tiposLancamento: TipoDeLancamento[]) =>
  tiposLancamento.find((t) => t.codigo === tipoId);

export function mudarDados<K extends keyof DadosDaCompra>(
  dados: DadosDaCompra,
  campo: K,
  valor: DadosDaCompra[K],
  tiposLancamento: TipoDeLancamento[],
): DadosDaCompra {
  if (dados[campo] === valor) return dados;
  const mudados = { ...dados, [campo]: valor };
  if (campo === 'fatura') return { ...mudados, origemDaFatura: 'escolhida' };
  if (campo !== 'data' && campo !== 'tipoId') return mudados;
  const fatura = calcularPrimeiraFatura(mudados.data, cartaoDaCompra(mudados.tipoId, tiposLancamento));
  return fatura === null ? mudados : { ...mudados, fatura, origemDaFatura: 'calculada' };
}

export function ajudaDaFatura(origem: OrigemDaFatura, cartao: DiasDoCartao | undefined): string {
  if (origem === 'escolhida') return 'Escolhida por você';
  if (origem === 'guardada') return 'Fatura em que a compra já está';
  if (!cartao) return 'Escolha o cartão para calcular a fatura';
  if (!cartao.diaFechamento) return 'Mês seguinte: cartão sem fechamento';
  if (!cartao.diaVencimento) return 'Mês seguinte: cartão sem vencimento';
  return `Pelo fechamento no dia ${cartao.diaFechamento}`;
}

export function mensagemDeSalvo(modo: ModoDaCompra, fatura: string): string {
  const acao = modo === 'edicao' ? 'Transação atualizada,' : 'Transação cadastrada';
  return `${acao} na fatura de ${rotuloDaFatura(fatura)}.`;
}

export function pagasSugeridas(parcela: Parcela, mesAtual: number): number {
  const cancelamento = lerCancelamento(parcela.nomeCompra);
  const total = cancelamento ? cancelamento.totalOriginal : parcela.numeroTotalParcela;
  const sugerido = cancelamento ? cancelamento.pagas : parcelasVencidasAte(parcela.primeiraFatura, total, mesAtual);
  return Math.max(1, Math.min(total - 1, sugerido || 1));
}

export function podeCancelar(parcela: Parcela | null): boolean {
  if (!parcela) return false;
  return parcela.numeroTotalParcela > 1 || lerCancelamento(parcela.nomeCompra) !== null;
}

export function abaDeAbertura(abaInicial: AbaTransacao, parcela: Parcela | null): AbaTransacao {
  return abaInicial === 'cancelar' && podeCancelar(parcela) ? 'cancelar' : 'dados';
}

export function erroDosDados(dados: DadosDaCompra): string | null {
  if (!dados.produto.trim()) return 'Informe o produto.';
  if (!parseCurrency(dados.valor)) return 'Informe o valor da compra.';
  if (!dados.data) return 'Informe a data da compra.';
  if (!dados.tipoId) return 'Selecione o tipo de lançamento (cartão).';
  if (!dados.categoriaId) return 'Escolha a categoria da compra.';
  if (dados.pessoas.length === 0) return 'Selecione ao menos uma pessoa.';
  return null;
}

export function erroDaReversao(tipoId: string, categoriaId: string): string | null {
  if (!tipoId) return ERRO_SEM_CARTAO;
  if (!categoriaId) return ERRO_SEM_CATEGORIA;
  return null;
}

export function erroDoCancelamento(
  tipoId: string,
  categoriaId: string,
  estorno: { valor: number; data: string } | null,
): string | null {
  const erro = erroDaReversao(tipoId, categoriaId);
  if (erro) return erro;
  if (!estorno) return null;
  if (estorno.valor <= 0) return 'Informe o valor do estorno.';
  if (!estorno.data) return 'Informe a data do estorno.';
  return null;
}

function nomeDoProduto(produto: string, cancelamento: InfoCancelamento | null): string {
  if (!cancelamento) return produto;
  const { pagas, totalOriginal, valorOriginal } = cancelamento;
  return nomeComCancelamento(produto.toUpperCase(), pagas, totalOriginal, valorOriginal);
}

export function compraDosDados(dados: DadosDaCompra, cancelamento: InfoCancelamento | null): CompraInput {
  return {
    nomeProduto: nomeDoProduto(dados.produto.trim(), cancelamento),
    valorProduto: parseCurrency(dados.valor),
    dataCompra: dados.data,
    primeiraFatura: dados.fatura,
    numeroParcelas: dados.numeroParcelas,
    nomePessoaCompra: dados.pessoas.join(','),
    tipoLancamentoId: dados.tipoId,
    categoriaId: dados.categoriaId || null,
  };
}

export function estornoDaParcela(
  parcela: Parcela,
  valor: number,
  data: string,
  tipoId: string,
  categoriaId: string,
  primeiraFatura: string | null,
): CompraInput {
  return {
    nomeProduto: `ESTORNO ${nomeSemMarcacao(parcela.nomeCompra)}`,
    valorProduto: -valor,
    dataCompra: data,
    primeiraFatura,
    numeroParcelas: 1,
    nomePessoaCompra: parcela.nomePessoa,
    tipoLancamentoId: tipoId,
    categoriaId: categoriaId || null,
  };
}

const parcelasRemovidas = (quantidade: number) =>
  quantidade === 1 ? `${quantidade} parcela removida` : `${quantidade} parcelas removidas`;

export function mensagemDoCancelamento(removidas: number, comEstorno: boolean): string {
  return `Cancelamento registrado: ${parcelasRemovidas(removidas)}${comEstorno ? ' e estorno lançado' : ''}.`;
}

export function rotuloDoBotaoDeCancelar(
  cancelamento: InfoCancelamento | null,
  pagas: number,
  removidas: number,
): string {
  if (cancelamento?.pagas === pagas) return 'Lançar estorno';
  return `Cancelar ${removidas} parcela${removidas === 1 ? '' : 's'}`;
}

export const indiceDoMes = (data: Date) => data.getFullYear() * 12 + data.getMonth();

export const dialogoLargo = ({
  edicao,
  temSimulacao,
  aba,
}: {
  edicao: boolean;
  temSimulacao: boolean;
  aba: AbaTransacao;
}) => (!edicao && temSimulacao) || aba === 'cancelar';
