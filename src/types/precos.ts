import type { FaixaDePrecos } from './passagens';

/** Resposta de GET /v1/precos: produtos do robô de preços, histórico e alertas. */

export interface ProdutoInput {
  nome: string;
  ativo: boolean;
  termoBusca: string;
  /** Todas precisam aparecer no título do anúncio; "a|b" = um ou outro. */
  deveConter: string[];
  /** Descarta o anúncio se alguma aparecer no título. */
  naoConter: string[];
  precoAlvo: number | null;
  /** Anúncios abaixo disto são ignorados (acessório ou golpe). */
  precoMinimo: number | null;
  quedaPct: number;
}

export interface Cashback {
  precoCheio: number;
  percentual: number;
  valor: number;
}

export interface OfertaPreco {
  /** Momento da busca (ISO, UTC). */
  em: string;
  preco: number;
  loja: string | null;
  fonte: string;
  titulo: string | null;
  url: string | null;
  cashback: Cashback | null;
}

/** Último e menor preço, maior e buscas: de todo o histórico. Média: últimos 30 dias.
 * Cada busca vale pelo menor preço entre as fontes. */
export interface ResumoPreco {
  ultimo: OfertaPreco;
  minimo: OfertaPreco;
  maximo: number;
  media30Dias: number | null;
  buscasDaMedia: number;
  buscas: number;
  /** Melhor oferta de cada fonte na última busca, mais barata primeiro. */
  fontes: OfertaPreco[];
  recente: boolean;
  trintaDias: FaixaDePrecos | null;
  noventaDias: FaixaDePrecos | null;
}

export interface PontoPrecoProduto {
  em: string;
  preco: number;
  loja: string | null;
}

export interface ProdutoMonitorado extends ProdutoInput {
  id: number;
  falhasSeguidas: number;
  resumo: ResumoPreco | null;
  pontos: PontoPrecoProduto[];
  vigia: Vigia | null;
}

export interface Vigia {
  valorPago: number;
  ate: string;
}

export interface CompraPrecoInput {
  valorPago: number;
  loja: string | null;
  compradoEm: string;
}

export interface CompraPreco extends CompraPrecoInput {
  id: number;
  produtoId: number | null;
  produto: string;
  mediaDaEpoca: number | null;
  vigiarAte: string | null;
}

export interface PalavraDoAnuncio {
  palavra: string;
  precos: number;
  anuncios: string[];
}

export interface AlertaPreco {
  produtoId: number;
  produto: string;
  preco: number;
  loja: string | null;
  url: string | null;
  motivos: string;
  em: string;
}

export interface PainelPrecos {
  /** Nulo = o robô ainda não rodou. */
  geradoEm: string | null;
  intervaloHoras: number | null;
  desatualizado: boolean;
  dias: number;
  agrupamento: 'busca' | 'dia';
  minimoDaMedia: number;
  produtos: ProdutoMonitorado[];
  alertas: AlertaPreco[];
}
