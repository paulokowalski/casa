import { useEffect, useMemo, useState } from 'react';
import type { Pessoa } from '../contexts/PessoaContext';
import { atrasadasEm, type Pendencia } from '../lib/financas/pendencias';
import { carregarPendenciasDaVisao } from '../services/pendencias';
import { dateToISO } from '../utils/format';

interface PendenciasLidas {
  pessoas: Pessoa[];
  pendencias: Pendencia[];
}

export function usePendencias(pessoas: Pessoa[], versao: number): { atrasadas: Pendencia[]; erro: string | null } {
  const [lidas, setLidas] = useState<PendenciasLidas | null>(null);
  const [falhouPara, setFalhouPara] = useState<Pessoa[] | null>(null);

  useEffect(() => {
    if (pessoas.length === 0) return;
    let ativo = true;
    carregarPendenciasDaVisao(pessoas, new Date())
      .then((pendencias) => {
        if (!ativo) return;
        setLidas({ pessoas, pendencias });
        setFalhouPara(null);
      })
      .catch(() => ativo && setFalhouPara(pessoas));
    return () => {
      ativo = false;
    };
  }, [pessoas, versao]);

  const atrasadas = useMemo(
    () => (lidas?.pessoas === pessoas ? atrasadasEm(lidas.pendencias, dateToISO(new Date())) : []),
    [lidas, pessoas],
  );
  return { atrasadas, erro: falhouPara === pessoas ? 'Não foi possível conferir os atrasados.' : null };
}
