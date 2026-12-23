import { ultimos12Meses, variacaoFipe } from '../../../lib/veiculos/historicoFipe';
import type { Veiculo } from '../../../types/veiculos';
import { MONTHS_SHORT_PT } from '../../../utils/format';
import type { FipeDoCarro, FipeHistorico } from './tipos';

const MESES_DA_PROJECAO = 12;

function rotuloDoMes(mesReferencia: string): string {
  const [mes, ano] = mesReferencia.split('/');
  return `${MONTHS_SHORT_PT[Number(mes) - 1]}/${ano.slice(2)}`;
}

function fipeDoCarro({ id, apelido, modelo, historico }: Veiculo): FipeDoCarro {
  const pontos = ultimos12Meses(historico);
  const atual = pontos.at(-1)?.valor ?? null;
  const variacao = variacaoFipe(historico);
  return {
    id,
    nome: apelido,
    descricao: `${apelido} · ${modelo}`,
    pontos: pontos.map(({ mesReferencia, valor }) => ({ rotulo: rotuloDoMes(mesReferencia), valor })),
    atual,
    variacao,
    projecao12m: atual !== null && variacao ? Math.max(0, atual + variacao.mediaMensal * MESES_DA_PROJECAO) : null,
  };
}

function resumoDos(carros: readonly FipeDoCarro[], semValor: number): string {
  if (carros.length === 0) return '';
  if (carros.length === 1) return carros[0].descricao;
  return `${carros.length} carros${semValor > 0 ? ` · ${semValor} sem valor` : ''}`;
}

export function montarFipe(veiculos: unknown): FipeHistorico {
  const lista: Veiculo[] = Array.isArray(veiculos) ? veiculos : [];
  const carros = lista.map(fipeDoCarro);
  const valores = carros.flatMap(({ atual }) => (atual === null ? [] : [atual]));
  return {
    carros,
    total: valores.length > 0 ? valores.reduce((soma, valor) => soma + valor, 0) : null,
    descricao: resumoDos(carros, carros.length - valores.length),
  };
}
