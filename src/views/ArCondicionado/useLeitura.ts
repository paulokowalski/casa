import { useCallback, useRef, useState } from 'react';
import { useRepetir } from '../Servidor/useRepetir';
import { mensagemDoErro } from '../../utils/erros';

interface Resposta<T, V> {
  de: () => Promise<T>;
  valor: V;
}

const daEscolhaAtual = <T, V>(resposta: Resposta<T, V> | null, ler: () => Promise<T>): V | null =>
  resposta?.de === ler ? resposta.valor : null;

export function useLeitura<T>(ler: () => Promise<T>, intervaloMs: number) {
  const [lido, setLido] = useState<Resposta<T, T> | null>(null);
  const [falha, setFalha] = useState<Resposta<T, string> | null>(null);
  const pedido = useRef(0);
  const atualizar = useCallback(() => {
    const este = ++pedido.current;
    ler()
      .then((valor) => {
        if (este !== pedido.current) return;
        setLido({ de: ler, valor });
        setFalha(null);
      })
      .catch((e: unknown) => este === pedido.current && setFalha({ de: ler, valor: mensagemDoErro(e) }));
  }, [ler]);
  useRepetir(atualizar, intervaloMs);
  return { valor: daEscolhaAtual(lido, ler), erro: daEscolhaAtual(falha, ler), atualizar };
}
