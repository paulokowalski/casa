import { useEffect, useMemo, useState } from 'react';
import type { Pessoa } from '../contexts/PessoaContext';
import { atrasadasEm, type Pendencia } from '../lib/financas/pendencias';
import { carregarPendenciasDaVisao } from '../services/pendencias';
import { dateToISO } from '../utils/format';

interface PendenciasLidas {
  pessoas: Pessoa[];
  pendencias: Pendencia[];
}

interface PendenciasDaVisao {
  atrasadas: Pendencia[];
  erro: string | null;
  conferindo: boolean;
}

export function usePendencias(pessoas: Pessoa[], versao: number): PendenciasDaVisao {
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
  const falhou = falhouPara === pessoas;
  return {
    atrasadas,
    erro: falhou ? 'Não foi possível conferir os atrasados.' : null,
    conferindo: pessoas.length > 0 && lidas?.pessoas !== pessoas && !falhou,
  };
}
