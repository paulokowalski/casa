import type { CategoriaDoOrcamento, GrupoDeOrcamento } from '../../types/categorias';
import type { Lancamento } from '../../types/contas';
import type { Parcela } from '../../types/financas';

export type CategoriasPorChave = ReadonlyMap<string, CategoriaDoOrcamento>;

export const SEM_CATEGORIA = 'Outros';

export interface DivisaoDoOrcamento {
  essenciais: number;
  estiloDeVida: number;
  semClassificacao: number;
}

interface Gasto {
  valor: number;
  grupo: GrupoDeOrcamento;
  classificado: boolean;
}

export const chaveDaCategoria = (nome: string | null | undefined): string => (nome || SEM_CATEGORIA).toUpperCase();

export const categoriasPorChave = (categorias: readonly CategoriaDoOrcamento[]): CategoriasPorChave =>
  new Map(categorias.map((c) => [chaveDaCategoria(c.nome), c]));

export function dividirOrcamento(
  contas: readonly Lancamento[],
  parcelas: readonly Parcela[],
  categorias: CategoriasPorChave,
): DivisaoDoOrcamento {
  const gasto = (valor: number, categoria: string | null | undefined, semEscolha: GrupoDeOrcamento): Gasto => {
    const escolhido = categorias.get(chaveDaCategoria(categoria))?.grupo;
    return { valor, grupo: escolhido ?? semEscolha, classificado: Boolean(escolhido) };
  };
  const gastos = [
    ...contas.map((l) => gasto(l.valor, l.categoria, 'ESSENCIAL')),
    ...parcelas.map((p) => gasto(Number(p.valorParcela) || 0, p.categoria, 'ESTILO_DE_VIDA')),
  ];
  const somar = (serve: (g: Gasto) => boolean) => gastos.filter(serve).reduce((total, g) => total + g.valor, 0);
  return {
    essenciais: somar((g) => g.grupo === 'ESSENCIAL'),
    estiloDeVida: somar((g) => g.grupo === 'ESTILO_DE_VIDA'),
    semClassificacao: somar((g) => !g.classificado),
  };
}

export function comGrupo(
  categorias: CategoriaDoOrcamento[],
  id: string,
  grupo: GrupoDeOrcamento | null,
): CategoriaDoOrcamento[] {
  return categorias.map((c) => (c.id === id ? { ...c, grupo } : c));
}
