import { useCallback, useRef, useState } from 'react';
import type { OpcaoFipe } from '../../types/veiculos';
import { mensagemDoErro } from '../../utils/erros';

export function useOpcoes() {
  const [opcoes, setOpcoes] = useState<OpcaoFipe[]>([]);
  const [carregando, setCarregando] = useState(false);
  const pedidoAtual = useRef(0);
  const carregar = useCallback((pedido: Promise<OpcaoFipe[]> | null, aoErrar: (mensagem: string) => void) => {
    const meuPedido = ++pedidoAtual.current;
    const ehOAtual = () => meuPedido === pedidoAtual.current;
    setOpcoes([]);
    if (!pedido) {
      setCarregando(false);
      return;
    }
    setCarregando(true);
    pedido
      .then((novas) => ehOAtual() && setOpcoes(novas))
      .catch((e: unknown) => ehOAtual() && aoErrar(mensagemDoErro(e)))
      .finally(() => ehOAtual() && setCarregando(false));
  }, []);
  return { opcoes, carregando, carregar };
}

export type Opcoes = ReturnType<typeof useOpcoes>;
