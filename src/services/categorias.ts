import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import type { CategoriaDoOrcamento, GrupoDeOrcamento } from '../types/categorias';

export const categoriasService = {
  listar: () =>
    comErro(
      api.get<CategoriaDoOrcamento[]>(API_URLS.CATEGORIAS),
      'Não foi possível carregar a classificação das categorias.',
    ),

  classificar: (id: string, grupo: GrupoDeOrcamento | null) =>
    comErro(
      api.put<CategoriaDoOrcamento>(API_URLS.CATEGORIA_GRUPO(id), { grupo }),
      'Não foi possível salvar a classificação.',
    ),
};
