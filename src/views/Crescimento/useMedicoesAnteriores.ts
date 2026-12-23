import { useEffect, useState } from 'react';
import { crescimentoApi } from '../../services/crescimento';
import type { Medicao } from '../../types/crescimento';

const NENHUMA: Medicao[] = [];

export function useMedicoesAnteriores(criancaId: string, buscar: boolean): Medicao[] {
  const [medicoes, setMedicoes] = useState(NENHUMA);

  useEffect(() => {
    if (!buscar) return;
    let atual = true;
    crescimentoApi
      .medicoes(criancaId)
      .then((lista) => atual && setMedicoes(lista))
      .catch(() => atual && setMedicoes(NENHUMA));
    return () => {
      atual = false;
      setMedicoes(NENHUMA);
    };
  }, [criancaId, buscar]);

  return buscar ? medicoes : NENHUMA;
}
