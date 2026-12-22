import { useCallback, useEffect, useRef, useState } from 'react';
import { cartoesService } from '../../services/cartoes';
import type { Cartao, FaturaEmAberto } from '../../types/cartoes';
import { mensagemDoErro } from '../../utils/erros';

export function useCartoes() {
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [emAberto, setEmAberto] = useState<FaturaEmAberto[] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);

  const carregar = useCallback(async () => {
    pedido.current += 1;
    const atual = pedido.current;
    setCarregando(true);
    setErro(null);
    const [lista, faturas] = await Promise.allSettled([cartoesService.listar(), cartoesService.faturasEmAberto()]);
    if (atual !== pedido.current) return;
    if (lista.status === 'fulfilled') setCartoes(lista.value);
    setEmAberto(faturas.status === 'fulfilled' ? faturas.value : null);
    const falha = [lista, faturas].find((r) => r.status === 'rejected');
    if (falha) setErro(mensagemDoErro(falha.reason));
    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar();
    return () => {
      pedido.current += 1;
    };
  }, [carregar]);

  return { cartoes, emAberto, carregando, erro, carregar };
}
