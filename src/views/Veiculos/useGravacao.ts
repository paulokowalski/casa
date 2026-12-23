import { useState } from 'react';
import { mensagemDoErro } from '../../utils/erros';

export function useGravacao(aoGravar: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const gravar = (pedido: Promise<void>) => {
    setOcupado(true);
    setErro(null);
    pedido
      .then(aoGravar)
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setOcupado(false));
  };

  return { ocupado, erro, gravar };
}
