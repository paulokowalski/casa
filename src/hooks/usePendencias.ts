import { useEffect, useMemo, useState } from 'react';
import { atrasadasEm, type Pendencia } from '../lib/financas/pendencias';
import { carregarPendencias } from '../services/pendencias';
import { dateToISO } from '../utils/format';

interface PendenciasDaPessoa {
  pessoaId: number;
  pendencias: Pendencia[];
}

export function usePendencias(
  pessoaId: number | null,
  versao: number,
): { atrasadas: Pendencia[]; erro: string | null } {
  const [lidas, setLidas] = useState<PendenciasDaPessoa | null>(null);
  const [falhouPara, setFalhouPara] = useState<number | null>(null);

  useEffect(() => {
    if (pessoaId === null) return;
    let ativo = true;
    carregarPendencias(pessoaId, new Date())
      .then((pendencias) => {
        if (!ativo) return;
        setLidas({ pessoaId, pendencias });
        setFalhouPara(null);
      })
      .catch(() => ativo && setFalhouPara(pessoaId));
    return () => {
      ativo = false;
    };
  }, [pessoaId, versao]);

  const atrasadas = useMemo(
    () => (lidas && lidas.pessoaId === pessoaId ? atrasadasEm(lidas.pendencias, dateToISO(new Date())) : []),
    [lidas, pessoaId],
  );
  const falhou = pessoaId !== null && falhouPara === pessoaId;
  return { atrasadas, erro: falhou ? 'Não foi possível conferir os atrasados.' : null };
}
