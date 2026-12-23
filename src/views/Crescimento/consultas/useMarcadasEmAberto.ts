import { useEffect, useState } from 'react';
import { crescimentoApi } from '../../../services/crescimento';
import type { ConsultaMarcada } from '../../../types/crescimento';

export interface MarcadasEmAberto {
  situacao: 'conferindo' | 'conferidas' | 'falhou';
  marcadas: ConsultaMarcada[];
}

const CONFERINDO: MarcadasEmAberto = { situacao: 'conferindo', marcadas: [] };

export const NADA_A_CONFERIR: MarcadasEmAberto = { situacao: 'conferidas', marcadas: [] };

export function useMarcadasEmAberto(criancaId: string, conferir: boolean): MarcadasEmAberto {
  const [resultado, setResultado] = useState(CONFERINDO);

  useEffect(() => {
    if (!conferir) return;
    let atual = true;
    crescimentoApi
      .consultas(criancaId)
      .then((marcadas) => atual && setResultado({ situacao: 'conferidas', marcadas }))
      .catch(() => atual && setResultado({ situacao: 'falhou', marcadas: [] }));
    return () => {
      atual = false;
      setResultado(CONFERINDO);
    };
  }, [criancaId, conferir]);

  return conferir ? resultado : NADA_A_CONFERIR;
}
