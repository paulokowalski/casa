import { useEffect } from 'react';
import { useParametrosDaUrl } from '../../hooks/useParametrosDaUrl';

export function useCartaoPedido(parametro: string, carregou: boolean, idDoCartao: (id: string) => string) {
  const [params, trocarParametros] = useParametrosDaUrl();
  const pedido = params.get(parametro);
  useEffect(() => {
    if (!pedido || !carregou) return;
    document.getElementById(idDoCartao(pedido))?.scrollIntoView({ block: 'start' });
    trocarParametros((atuais) => {
      atuais.delete(parametro);
      return atuais;
    });
  }, [parametro, pedido, carregou, idDoCartao, trocarParametros]);
}
