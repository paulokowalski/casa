import { useEffect, useState } from 'react';
import { todayISO } from '../../utils/format';

const ATUALIZAR_AGORA_MS = 60_000;
const MINUTOS_NA_HORA = 60;

const minutosDe = (d: Date) => d.getHours() * MINUTOS_NA_HORA + d.getMinutes();

export function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), ATUALIZAR_AGORA_MS);
    return () => window.clearInterval(t);
  }, []);
  return { hoje: todayISO(), minutosAgora: minutosDe(agora) };
}
