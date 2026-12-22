import { useRef, useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { filtrosService } from '../../services/financas';
import type { Item, TipoDeLancamento } from '../../types/financas';
import { mensagemDoErro } from '../../utils/erros';

export function useNovaTransacao() {
  const { notify } = useToast();
  const [aberta, setAberta] = useState(false);
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [tiposLancamento, setTiposLancamento] = useState<TipoDeLancamento[]>([]);
  const lendo = useRef(false);

  const abrir = async () => {
    if (lendo.current) return;
    lendo.current = true;
    try {
      const [listaCategorias, listaTipos] = await Promise.all([
        filtrosService.categorias(),
        filtrosService.tiposLancamento(),
      ]);
      setCategorias(listaCategorias);
      setTiposLancamento(listaTipos);
      setAberta(true);
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível abrir a nova transação.'), 'error');
    } finally {
      lendo.current = false;
    }
  };

  return {
    aberta,
    categorias,
    tiposLancamento,
    abrir: () => void abrir(),
    fechar: () => setAberta(false),
  };
}
