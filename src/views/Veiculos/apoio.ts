import type { FichaTecnica, Veiculo } from '../../types/veiculos';
import { formatVariacao } from '../../utils/format';

const numero = (v: number) => v.toLocaleString('pt-BR');

/** Variação (%) do valor FIPE do mês de 12 meses atrás (ou o mais antigo) até o último; null sem dois pontos. */
export function variacao12Meses(v: Veiculo): number | null {
  const h = v.historico;
  if (h.length < 2) return null;
  const inicio = h[Math.max(0, h.length - 13)].valor;
  return inicio ? (h[h.length - 1].valor / inicio - 1) * 100 : null;
}

/** "+3,2%", "-10,0%" ou "—". */
export const textoDaVariacao = (variacao: number | null) => (variacao === null ? '—' : formatVariacao(variacao));

/** Ano-modelo para mostrar: a FIPE usa 32000 para zero km. */
export const anoDoModelo = (ano: number) => (ano >= 32000 ? '0 km' : String(ano));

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
