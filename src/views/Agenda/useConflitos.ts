import { useEffect, useMemo, useState } from 'react';
import { agendaService } from '../../services/agenda';
import type { ItemAgenda } from '../../types/agenda';
import { conflitosDe, type HorarioDoCompromisso } from './conflitos';
import { semOsOcultos } from './telaDaAgenda';

const ESPERA_AO_DIGITAR_MS = 400;

export function useConflitos({ id, data, hora }: HorarioDoCompromisso, ocultos: ReadonlySet<string>): ItemAgenda[] {
  const [doDia, setDoDia] = useState<{ data: string; itens: ItemAgenda[] } | null>(null);
  const dataAConferir = hora ? data : '';

  useEffect(() => {
    if (!dataAConferir) return;
    let vale = true;
    const espera = setTimeout(() => {
      agendaService
        .itens(dataAConferir, dataAConferir)
        .then((itens) => vale && setDoDia({ data: dataAConferir, itens }))
        .catch(() => vale && setDoDia(null));
    }, ESPERA_AO_DIGITAR_MS);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [dataAConferir]);

  return useMemo(
    () => (doDia?.data === data ? conflitosDe(semOsOcultos(doDia.itens, ocultos), { id, data, hora }) : []),
    [doDia, ocultos, id, data, hora],
  );
}
