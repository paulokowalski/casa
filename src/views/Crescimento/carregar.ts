import type { Crianca, Familia } from '../../types/crescimento';

export interface ApiInicial {
  abrirFotos: () => Promise<void>;
  familias: () => Promise<Familia[]>;
  criancas: (familiaId: string) => Promise<Crianca[]>;
}

/**
 * Famílias e crianças da tela. Antes, grava o cookie das fotos (as <img> não mandam o login no cabeçalho); se ele
 * falhar, a tela abre do mesmo jeito, só sem as imagens.
 */
export async function carregarTudo(api: ApiInicial): Promise<{ familias: Familia[]; criancas: Crianca[] }> {
  const [, familias] = await Promise.all([api.abrirFotos().catch(() => undefined), api.familias()]);
  const listas = await Promise.all(familias.map((f) => api.criancas(f.id)));
  return { familias, criancas: listas.flat() };
}
