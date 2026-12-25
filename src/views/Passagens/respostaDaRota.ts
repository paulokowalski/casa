import type { Tone } from '../../styles/tokens';
import type { FaixaDePrecos, RotaPassagem } from '../../types/passagens';
import { brl } from './apoio';

export type TipoDeResposta = 'alvo' | 'semBase' | 'estavel' | 'menor' | 'bom' | 'normal' | 'caro';

export const DIAS_PARA_COMPARAR = 7;

export const RESPOSTAS: Record<TipoDeResposta, { rotulo: string; tom: Tone }> = {
  alvo: { rotulo: 'No alvo', tom: 'success' },
  semBase: { rotulo: 'Ainda sem base para dizer', tom: 'neutral' },
  estavel: { rotulo: 'Preço estável', tom: 'info' },
  menor: { rotulo: 'Perto do menor', tom: 'success' },
  bom: { rotulo: 'Bom', tom: 'success' },
  normal: { rotulo: 'Normal', tom: 'neutral' },
  caro: { rotulo: 'Caro', tom: 'warning' },
};

export function respostaDaRota(
  { precoAlvo, trintaDias }: Pick<RotaPassagem, 'precoAlvo' | 'trintaDias'>,
  agora: number | null,
): TipoDeResposta | null {
  if (agora === null) return null;
  if (precoAlvo && agora <= precoAlvo) return 'alvo';
  if (!trintaDias || trintaDias.dias < DIAS_PARA_COMPARAR) return 'semBase';
  const { menor, maior, media } = trintaDias;
  if (maior * 100 < menor * 110) return 'estavel';
  if (agora * 100 <= menor * 105) return 'menor';
  if (agora * 100 <= media * 90) return 'bom';
  if (agora * 100 >= media * 110) return 'caro';
  return 'normal';
}

export function fraseDaResposta(agora: number, faixa: FaixaDePrecos | null, diasAteAIda: number | null): string {
  const preco = `${brl(agora)}; ${comparacao(faixa)}.`;
  if (diasAteAIda === null || diasAteAIda < 1) return preco;
  return `${preco} ${diasAteAIda === 1 ? 'Falta 1 dia' : `Faltam ${diasAteAIda} dias`} para a primeira ida.`;
}

function comparacao(faixa: FaixaDePrecos | null): string {
  const dias = faixa?.dias ?? 0;
  if (!faixa || dias < DIAS_PARA_COMPARAR)
    return `há ${dias} ${dias === 1 ? 'dia' : 'dias'} com preço, de ${DIAS_PARA_COMPARAR} para comparar`;
  const { menor, maior } = faixa;
  const valores = menor === maior ? `sempre ${brl(menor)}` : `de ${brl(menor)} a ${brl(maior)}`;
  return `em 30 dias, o melhor preço do dia foi ${valores}`;
}
