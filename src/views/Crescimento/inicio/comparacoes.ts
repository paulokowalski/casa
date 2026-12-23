import type { GanhoPeso, UltimaMedida } from '../../../types/crescimento';
import { cm, dataCurta, percentil } from '../formato';

const PESO_COMO: [number, string][] = [
  [0, 'um melão'],
  [2.8, 'um gatinho'],
  [4.5, 'um saco de arroz de 5 kg'],
  [6, 'uma melancia pequena'],
  [7.5, 'uma melancia'],
  [9.5, 'um cachorrinho beagle'],
  [12, 'uma abóbora gigante'],
  [15, 'um pneu de carro'],
  [19, 'um galão de água de 20 litros'],
];

const ALTURA_COMO: [number, string][] = [
  [0, 'um ursinho de pelúcia'],
  [60, 'um violão infantil'],
  [72, 'um violão'],
  [85, 'uma cadeira'],
  [95, 'um pinguim-imperador'],
  [110, 'um canguru pequeno'],
];

function como(tabela: [number, string][], valor: number) {
  return tabela.reduce((achado, [min, txt]) => (valor >= min ? txt : achado), tabela[0][1]);
}

export function fraseDoPeso(peso: UltimaMedida | undefined): string {
  return peso ? `do peso de ${como(PESO_COMO, peso.valor)}` : 'ainda sem pesagem';
}

export function fraseDaAltura(altura: UltimaMedida | undefined): string {
  return altura ? `do tamanho de ${como(ALTURA_COMO, altura.valor)}` : 'ainda sem medida';
}

export function fraseDaCabeca(cabeca: UltimaMedida | undefined, perimetroAoNascer: number | null): string {
  if (!cabeca) return 'ainda sem medida';
  if (perimetroAoNascer != null && cabeca.valor > perimetroAoNascer)
    return `cresceu ${cm(cabeca.valor - perimetroAoNascer)} desde que nasceu`;
  return 'perímetro da cabeça';
}

export function detalheDaMedida(medida: UltimaMedida): string {
  return [percentil(medida.percentil), dataCurta(medida.data, false)].filter(Boolean).join(' · ');
}

export function esperadoDoGanho(ganho: GanhoPeso): string {
  if (ganho.esperadoMinimo == null) return '';
  return `; o esperado nesta idade é ${ganho.esperadoMinimo}–${ganho.esperadoMaximo} g/dia`;
}

export interface FraseDoGanho {
  verbo: string;
  quanto: string;
  resto: string;
}

function porDia(gramasPorDia: number): string {
  const arredondado = Math.round(gramasPorDia);
  return `${arredondado < 0 ? '−' : ''}${Math.abs(arredondado)} g/dia`;
}

export function fraseDoGanho(ganho: GanhoPeso): FraseDoGanho {
  const periodo = ` em ${ganho.dias} dias`;
  if (ganho.gramas === 0) return { verbo: 'Manteve o peso', quanto: '', resto: `${periodo}.` };
  return {
    verbo: ganho.gramas > 0 ? 'Ganhou' : 'Perdeu',
    quanto: `${Math.abs(ganho.gramas).toLocaleString('pt-BR')} g`,
    resto: `${periodo} (${porDia(ganho.gramasPorDia)}${esperadoDoGanho(ganho)}).`,
  };
}
