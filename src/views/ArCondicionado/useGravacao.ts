import { useState } from 'react';
import { mensagemDoErro } from '../../utils/erros';

export function useGravacao(aoGravar: () => void) {
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const gravar = (pedido: Promise<unknown>) => {
    setGravando(true);
    pedido
      .then(() => {
        setErro(null);
        aoGravar();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setGravando(false));
  };
  return { gravando, erro, gravar };
}
