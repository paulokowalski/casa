export type TomInsight = 'bom' | 'ruim' | 'neutro' | 'info';
export interface InsightDia {
  id: string;
  icone:
    | 'sol'
    | 'grafico'
    | 'dolar'
    | 'carro'
    | 'trofeu'
    | 'conta'
    | 'cartao'
    | 'dica'
    | 'servidor'
    | 'internet'
    | 'aviao'
    | 'etiqueta'
    | 'crianca'
    | 'agenda';
  tom: TomInsight;
  titulo: string;
  texto: string;
  prioridade?: number;
  link?: string;
  acao?: { rotulo: string; executar: () => Promise<unknown> };
}
