import { useCallback, useEffect, useMemo, useState } from 'react';
import { categoriasPorChave, comGrupo } from '../lib/financas/orcamentoPorCategoria';
import { categoriasService } from '../services/categorias';
import type { CategoriaDoOrcamento, GrupoDeOrcamento } from '../types/categorias';
import { mensagemDoErro } from '../utils/erros';

export function useCategoriasDoOrcamento() {
  const [categorias, setCategorias] = useState<CategoriaDoOrcamento[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    categoriasService
      .listar()
      .then((lidas) => {
        if (!ativo) return;
        setCategorias(lidas);
        setErro(null);
      })
      .catch((e: unknown) => ativo && setErro(mensagemDoErro(e)));
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const classificar = useCallback(async (categoria: CategoriaDoOrcamento, grupo: GrupoDeOrcamento | null) => {
    const trocar = (novo: GrupoDeOrcamento | null) =>
      setCategorias((atuais) => (atuais ? comGrupo(atuais, categoria.id, novo) : atuais));
    trocar(grupo);
    try {
      await categoriasService.classificar(categoria.id, grupo);
    } catch (e) {
      trocar(categoria.grupo);
      throw e;
    }
  }, []);

  const tentarDeNovo = useCallback(() => setTentativa((n) => n + 1), []);
  const porChave = useMemo(() => categoriasPorChave(categorias ?? []), [categorias]);

  return { categorias, erro, tentarDeNovo, classificar, porChave };
}
