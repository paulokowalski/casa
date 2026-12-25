import type {
  CompraGravada,
  CompraPassagem,
  CompraPassagemInput,
  DataPassagem,
  RotaPassagem,
  SeriePreco,
} from '../../types/passagens';
import type { Tone } from '../../styles/tokens';
import { melhorPrecoDeAgora } from '../../lib/passagens';
import { toCurrencyInput } from '../../utils/format';
import { reais } from '../../utils/numeroDigitado';

export interface FormCompra {
  origem: string;
  destino: string;
  ida: string;
  volta: string;
  companhia: string;
  valor: string;
}

export type AvisoDaGravacao = [mensagem: string, gravidade: 'success' | 'warning'];

const VALOR_MAXIMO = 1_000_000;
const AEROPORTO = /^[A-Z]{3}$/;
const SEM_DATA: DataPassagem = { ida: '', volta: null };

const aeroporto = (codigo: string) => codigo.trim().toUpperCase();
const unicoOu = <T>(lista: T[], padrao: T): T => (lista.length === 1 ? lista[0] : padrao);

export const dadosDoTrecho = ({ origem, destino, ida, volta, ultimo, recente }: SeriePreco): FormCompra => ({
  origem,
  destino,
  ida,
  volta: volta ?? '',
  companhia: recente ? ultimo.cias : '',
  valor: recente ? toCurrencyInput(ultimo.preco) : '',
});

export function dadosDaRota(rota: RotaPassagem, series: SeriePreco[]): FormCompra {
  const melhor = melhorPrecoDeAgora(series);
  if (melhor) return dadosDoTrecho(melhor);
  const { ida, volta } = unicoOu(rota.datas, SEM_DATA);
  return {
    origem: unicoOu(rota.origem, ''),
    destino: unicoOu(rota.destino, ''),
    ida,
    volta: volta ?? '',
    companhia: '',
    valor: '',
  };
}

export const dadosDaCompra = (compra: CompraPassagem): FormCompra => ({
  origem: compra.origem,
  destino: compra.destino,
  ida: compra.ida,
  volta: compra.volta ?? '',
  companhia: compra.companhia ?? '',
  valor: toCurrencyInput(compra.valorPago),
});

export function errosDaCompra(form: FormCompra): Partial<Record<keyof FormCompra, string>> {
  const erros: Partial<Record<keyof FormCompra, string>> = {};
  const valor = reais(form.valor);
  if (valor !== null && !(valor > 0 && valor <= VALOR_MAXIMO)) erros.valor = 'De 0,01 a 1.000.000. Ex.: 1.234,50';
  if (form.ida && form.volta && form.volta < form.ida) erros.volta = 'Antes da ida';
  const destino = aeroporto(form.destino);
  if (destino && destino === aeroporto(form.origem)) erros.destino = 'Igual à origem';
  return erros;
}

export const compraCompleta = (form: FormCompra): boolean =>
  [form.origem, form.destino].every((codigo) => AEROPORTO.test(aeroporto(codigo))) &&
  form.ida !== '' &&
  reais(form.valor) !== null;

export const paraCompraInput = (form: FormCompra): CompraPassagemInput => ({
  origem: aeroporto(form.origem),
  destino: aeroporto(form.destino),
  ida: form.ida,
  volta: form.volta || null,
  companhia: form.companhia.trim() || null,
  valorPago: reais(form.valor) ?? 0,
});

export function comparacaoComAMedia({ valorPago, mediaDaEpoca }: Pick<CompraPassagem, 'valorPago' | 'mediaDaEpoca'>): {
  texto: string;
  tom: Tone;
} {
  if (mediaDaEpoca === null) return { texto: 'sem média na época', tom: 'neutral' };
  const pct = Math.round(Math.abs(1 - valorPago / mediaDaEpoca) * 100);
  if (pct === 0) return { texto: 'na média da época', tom: 'neutral' };
  return valorPago < mediaDaEpoca
    ? { texto: `${pct}% abaixo da média da época`, tom: 'success' }
    : { texto: `${pct}% acima da média da época`, tom: 'warning' };
}

const avisoDaNova = ({ compra, falhouNaAgenda }: CompraGravada): AvisoDaGravacao =>
  falhouNaAgenda
    ? ['Compra registrada e rota pausada, mas a viagem não entrou na Agenda. Marque por lá.', 'warning']
    : [`Compra registrada. "${compra.rota}" foi pausada.`, 'success'];

function avisoDaEdicao({ compra, falhouNaAgenda }: CompraGravada): AvisoDaGravacao {
  if (!falhouNaAgenda) return ['Compra atualizada.', 'success'];
  return compra.naMinhaAgenda
    ? ['Compra atualizada, mas o compromisso na Agenda não mudou. Ajuste por lá.', 'warning']
    : ['Compra atualizada, mas o compromisso está na Agenda de quem comprou e não mudou.', 'warning'];
}

export const avisoDaGravacao = (tipo: 'nova' | 'edicao', gravada: CompraGravada): AvisoDaGravacao =>
  tipo === 'nova' ? avisoDaNova(gravada) : avisoDaEdicao(gravada);
