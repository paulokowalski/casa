/** Resposta de GET /v1/precos: produtos do robô de preços, histórico e alertas. */

/** O que se envia para criar ou editar um produto (também serve para pausar: ativo = false). */
export interface ProdutoInput {
  nome: string;
  ativo: boolean;
  /** O que pesquisar no Buscapé, na KaBuM! e na Eneba (jogos). */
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

export interface OfertaPreco {
  /** Momento da busca (ISO, UTC). */
  em: string;
  preco: number;
  loja: string | null;
  fonte: string;
  titulo: string | null;
  url: string | null;
}

/** Último e menor preço, maior e buscas: de todo o histórico. Média: últimos 30 dias.
 * Cada busca vale pelo menor preço entre as fontes. */
export interface ResumoPreco {
  ultimo: OfertaPreco;
  minimo: OfertaPreco;
  maximo: number;
  media30Dias: number | null;
  buscas: number;
  /** Melhor oferta de cada fonte na última busca, mais barata primeiro. */
  fontes: OfertaPreco[];
}

export interface PontoPrecoProduto {
  em: string;
  preco: number;
  loja: string | null;
}

export interface ProdutoMonitorado extends ProdutoInput {
  id: number;
  /** Nulo = ainda sem buscas. */
  resumo: ResumoPreco | null;
  pontos: PontoPrecoProduto[];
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
  produtos: ProdutoMonitorado[];
  alertas: AlertaPreco[];
}
