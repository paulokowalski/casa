import type { Tone } from '../styles/tokens';
import type { FaixaDePrecos } from '../types/passagens';

export type TipoDeResposta = 'alvo' | 'semBase' | 'estavel' | 'menor' | 'bom' | 'normal' | 'caro';

export interface Comparacao {
  precoAlvo: number | null;
  trintaDias: FaixaDePrecos | null;
}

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

const emCentavos = (valor: number) => Math.round(valor * 100);

export function valeComprar({ precoAlvo, trintaDias }: Comparacao, agora: number | null): TipoDeResposta | null {
  if (agora === null) return null;
  if (precoAlvo && agora <= precoAlvo) return 'alvo';
  if (!trintaDias || trintaDias.dias < DIAS_PARA_COMPARAR) return 'semBase';
  const preco = emCentavos(agora);
  const menor = emCentavos(trintaDias.menor);
  const maior = emCentavos(trintaDias.maior);
  const media = emCentavos(trintaDias.media);
  if (maior * 100 < menor * 110) return 'estavel';
  if (preco * 100 <= menor * 105) return 'menor';
  if (preco * 100 <= media * 90) return 'bom';
  if (preco * 100 >= media * 110) return 'caro';
  return 'normal';
}

export function fraseDaResposta(agora: number, faixa: FaixaDePrecos | null, formatar: (v: number) => string): string {
  return `${formatar(agora)}; ${comparacao(faixa, formatar)}.`;
}

function comparacao(faixa: FaixaDePrecos | null, formatar: (v: number) => string): string {
  const dias = faixa?.dias ?? 0;
  if (!faixa || dias < DIAS_PARA_COMPARAR)
    return `há ${dias} ${dias === 1 ? 'dia' : 'dias'} com preço, de ${DIAS_PARA_COMPARAR} para comparar`;
  const { menor, maior } = faixa;
  const valores = menor === maior ? `sempre ${formatar(menor)}` : `de ${formatar(menor)} a ${formatar(maior)}`;
  return `em 30 dias, o melhor preço do dia foi ${valores}`;
}
