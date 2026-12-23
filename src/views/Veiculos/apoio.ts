import type { FichaTecnica, Veiculo } from '../../types/veiculos';
import { mesesDeHistorico } from '../../lib/veiculos/historicoFipe';
import { formatVariacao } from '../../utils/format';

const ANO_FIPE_DO_ZERO_KM = 32000;
const MESES_COMO_ZERO_KM = 12;

const numero = (v: number) => v.toLocaleString('pt-BR');

/** "+3,2%", "-10,0%" ou "—". */
export const textoDaVariacao = (variacao: number | null) => (variacao === null ? '—' : formatVariacao(variacao));

const ehZeroKm = (ano: number) => ano >= ANO_FIPE_DO_ZERO_KM;

/** Ano-modelo para mostrar: a FIPE usa 32000 para zero km. */
export const anoDoModelo = (ano: number) => (ehZeroKm(ano) ? '0 km' : String(ano));

export const pedeAnoModelo = (v: Veiculo): boolean =>
  ehZeroKm(v.ano) && mesesDeHistorico(v.historico) >= MESES_COMO_ZERO_KM;

/** Mês do eixo do gráfico: "03/2026" vira "03/26"; outro formato fica como veio. */
export const mesDoGrafico = (mesReferencia: string) => mesReferencia.replace(/^(\d{2})\/\d{2}(\d{2})$/, '$1/$2');

/** Campos preenchidos da ficha técnica, já formatados (os vazios ficam de fora). */
export function camposDaFicha(f: FichaTecnica): [string, string][] {
  const consumo = [
    f.consumoCidade !== null ? `${numero(f.consumoCidade)} cidade` : null,
    f.consumoEstrada !== null ? `${numero(f.consumoEstrada)} estrada` : null,
  ].filter(Boolean);
  const itens: [string, string | null][] = [
    ['Placa', f.placa],
    ['Cor', f.cor],
    ['Quilometragem', f.quilometragem !== null ? `${numero(f.quilometragem)} km` : null],
    ['Motor', f.motor],
    ['Potência', f.potenciaCv !== null ? `${f.potenciaCv} cv` : null],
    ['Câmbio', f.cambio],
    ['Consumo (km/l)', consumo.length ? consumo.join(' · ') : null],
  ];
  return itens.filter((i): i is [string, string] => Boolean(i[1]));
}
