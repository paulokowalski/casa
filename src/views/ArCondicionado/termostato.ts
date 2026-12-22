import type { ArAparelho } from '../../types/arCondicionado';
import { MAIOR_TEMPERATURA, MENOR_TEMPERATURA } from './apoio';

const CENTRO = 100;
const RAIO = 86;
const INICIO_EM_GRAUS = 135;
const VOLTA_EM_GRAUS = 270;

export function fracaoDaTemperatura(temperatura: number): number {
  const fracao = (temperatura - MENOR_TEMPERATURA) / (MAIOR_TEMPERATURA - MENOR_TEMPERATURA);
  return Math.min(1, Math.max(0, fracao));
}

export function faixaAteOAmbiente(ajustado: number | null, ambiente: number | null): [number, number] | null {
  if (ajustado === null || ambiente === null) return null;
  const pontas = [fracaoDaTemperatura(ajustado), fracaoDaTemperatura(ambiente)];
  const [de, ate] = [Math.min(...pontas), Math.max(...pontas)];
  return de === ate ? null : [de, ate];
}

export function pontoNoArco(fracao: number): { x: number; y: number } {
  const angulo = ((INICIO_EM_GRAUS + VOLTA_EM_GRAUS * fracao) * Math.PI) / 180;
  return { x: CENTRO + RAIO * Math.cos(angulo), y: CENTRO + RAIO * Math.sin(angulo) };
}

export function arcoDoTermostato(de: number, ate: number): string {
  const inicio = pontoNoArco(de);
  const fim = pontoNoArco(ate);
  const passaDeMeiaVolta = (ate - de) * VOLTA_EM_GRAUS > 180 ? 1 : 0;
  return `M${inicio.x},${inicio.y} A${RAIO},${RAIO} 0 ${passaDeMeiaVolta} 1 ${fim.x},${fim.y}`;
}

interface DesenhoDoTermostato {
  faixa: string | null;
  marcador: { x: number; y: number } | null;
  destaque: boolean;
}

export function desenhoDoTermostato({
  ligado,
  ajustado,
  ambiente,
}: Pick<ArAparelho, 'ligado' | 'ajustado' | 'ambiente'>): DesenhoDoTermostato {
  const faixa = ligado ? faixaAteOAmbiente(ajustado, ambiente) : null;
  return {
    faixa: faixa && arcoDoTermostato(...faixa),
    marcador: ajustado === null ? null : pontoNoArco(fracaoDaTemperatura(ajustado)),
    destaque: ligado,
  };
}
