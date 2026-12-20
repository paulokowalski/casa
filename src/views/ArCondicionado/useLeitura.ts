import { useCallback, useRef, useState } from 'react';
import { useRepetir } from '../Servidor/useRepetir';
import { mensagemDoErro } from '../../utils/erros';

export function useLeitura<T>(ler: () => Promise<T>, intervaloMs: number) {
  const [lido, setLido] = useState<{ de: () => Promise<T>; valor: T } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);
  const atualizar = useCallback(() => {
    const este = ++pedido.current;
    ler()
      .then((valor) => {
        if (este !== pedido.current) return;
        setLido({ de: ler, valor });
        setErro(null);
      })
      .catch((e: unknown) => este === pedido.current && setErro(mensagemDoErro(e)));
  }, [ler]);
  useRepetir(atualizar, intervaloMs);
  // a leitura de outra escolha não aparece enquanto a da escolha atual não chega
  return { valor: lido?.de === ler ? lido.valor : null, erro, atualizar };
}
