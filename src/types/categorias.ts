export type GrupoDeOrcamento = 'ESSENCIAL' | 'ESTILO_DE_VIDA';

export interface CategoriaDoOrcamento {
  id: string;
  nome: string;
  grupo: GrupoDeOrcamento | null;
}
