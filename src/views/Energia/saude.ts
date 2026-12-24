import type { SaudeSolar } from '../../types/geracaoSolar';
import { dateToISO } from '../../utils/format';

const horaDaLeitura = (iso: string) => `${iso.slice(11, 13)}h${iso.slice(14, 16)}`;

function quandoFoiALeitura(iso: string, hoje: Date): string {
  const dia = iso.slice(0, 10);
  if (dia === dateToISO(hoje)) return `às ${horaDaLeitura(iso)}`;
  const ontem = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 1);
  if (dia === dateToISO(ontem)) return `ontem às ${horaDaLeitura(iso)}`;
  return `em ${iso.slice(8, 10)}/${iso.slice(5, 7)} às ${horaDaLeitura(iso)}`;
}

export function textoDaSituacao(saude: Pick<SaudeSolar, 'ultimaLeitura'>, hoje: Date): string {
  if (!saude.ultimaLeitura) return 'Tudo funcionando';
  return `Tudo funcionando · última leitura ${quandoFoiALeitura(saude.ultimaLeitura, hoje)}`;
}
