import { useCallback, useState } from 'react';
import { controleDePedidos } from '../controleDePedidos';
import { mensagemDoErro } from '../../../utils/erros';

export function useLeituraDoPihole<T>(ler: () => Promise<T>) {
  const [dado, setDado] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [pedidos] = useState(controleDePedidos);
  const recarregar = useCallback(() => {
    const pedido = pedidos.iniciar();
    ler()
      .then((d) => {
        if (!pedidos.vale(pedido)) return;
        setDado(d);
        setErro(null);
      })
      .catch((e: unknown) => {
        if (pedidos.vale(pedido)) setErro(mensagemDoErro(e, 'Não foi possível ler o Pi-hole'));
      })
      .finally(() => {
        if (!pedidos.vale(pedido)) return;
        pedidos.terminar(pedido);
        setCarregando(false);
      });
  }, [ler, pedidos]);
  const repetir = useCallback(() => {
    if (!pedidos.ocupado()) recarregar();
  }, [pedidos, recarregar]);
  const gravar = useCallback(
    (d: T) => {
      pedidos.invalidar();
      setDado(d);
      setCarregando(false);
    },
    [pedidos],
  );
  return { dado, setDado: gravar, carregando, erro, recarregar, repetir };
}
