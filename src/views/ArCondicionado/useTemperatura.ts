import { useEffect, useMemo, useState } from 'react';
import { criarFilaDeTemperatura, NADA_ESCOLHIDO } from './filaDeTemperatura';

export function useTemperatura(lido: number | null, enviar: (valor: number) => Promise<void>) {
  const [escolhida, setEscolhida] = useState(NADA_ESCOLHIDO);
  const fila = useMemo(() => criarFilaDeTemperatura(enviar, setEscolhida), [enviar]);
  useEffect(() => fila.aoLer(lido), [fila, lido]);
  useEffect(() => () => fila.encerrar(), [fila]);
  return {
    ajustado: escolhida.pendente ?? escolhida.enviado ?? lido,
    mudando: escolhida.pendente !== null,
    escolher: fila.escolher,
    descartar: fila.descartar,
  };
}
