import { useCallback, useEffect, useRef, useState } from 'react';
import { mensagemDoErro } from '../../utils/erros';

export function useCarregar<T>(carregarMemorizado: () => Promise<T>, versao = 0) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const seq = useRef(0);

  const recarregar = useCallback(() => {
    const atual = ++seq.current;
    setCarregando(true);
    carregarMemorizado()
      .then((d) => {
        if (atual !== seq.current) return;
        setDados(d);
        setErro(null);
      })
      .catch((e: unknown) => atual === seq.current && setErro(mensagemDoErro(e)))
      .finally(() => atual === seq.current && setCarregando(false));
  }, [carregarMemorizado]);

  useEffect(() => {
    recarregar();
  }, [recarregar, versao]);

  return { dados, erro, carregando, recarregar, setDados };
}
