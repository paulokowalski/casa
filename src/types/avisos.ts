export type TomInsight = 'bom' | 'ruim' | 'neutro' | 'info';
export interface InsightDia {
  id: string;
  tom: TomInsight;
  titulo: string;
  texto: string;
  prioridade?: number;
  link?: string;
}
