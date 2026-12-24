import { useCallback, useEffect, useRef, useState } from 'react';
import { agendaService } from '../../services/agenda';
import type { ItemAgenda } from '../../types/agenda';
import { mensagemDoErro } from '../../utils/erros';
import { comConcluido } from './calendario';

interface DoPeriodo<T> {
  periodo: string;
  valor: T;
}

const SEM_ITENS: ItemAgenda[] = [];

const valorDe = <T>(guardado: DoPeriodo<T> | null, periodo: string): T | null =>
  guardado?.periodo === periodo ? guardado.valor : null;

export function useItensDaAgenda(de: string, ate: string) {
  const periodo = `${de}|${ate}`;
  const [resposta, setResposta] = useState<DoPeriodo<ItemAgenda[]> | null>(null);
  const [falha, setFalha] = useState<DoPeriodo<string> | null>(null);
  const ultimaBusca = useRef(0);

  const carregar = useCallback(() => {
    const busca = ++ultimaBusca.current;
    const vale = () => busca === ultimaBusca.current;
    setFalha(null);
    agendaService
      .itens(de, ate)
      .then((itens) => vale() && setResposta({ periodo, valor: itens }))
      .catch((e: unknown) => vale() && setFalha({ periodo, valor: mensagemDoErro(e) }));
  }, [de, ate, periodo]);
  useEffect(carregar, [carregar]);

  const marcarNaHora = useCallback(
    (chave: string, feito: boolean) =>
      setResposta((atual) => atual && { ...atual, valor: comConcluido(atual.valor, chave, feito) }),
    [],
  );

  const itens = valorDe(resposta, periodo);
  const erro = valorDe(falha, periodo);
  return {
    itens: itens ?? SEM_ITENS,
    erro,
    temItens: itens !== null,
    carregando: itens === null && erro === null,
    carregar,
    marcarNaHora,
  };
}
