import type { CompromissoInput, ItemAgenda, TipoItemAgenda } from '../../types/agenda';
import { hora, minutosDoDia } from './calendario';

const MINUTOS_DE_CONFLITO = 60;

const TIPOS_QUE_OCUPAM: readonly TipoItemAgenda[] = ['COMPROMISSO', 'CONSULTA', 'GOOGLE'];

const emLista = new Intl.ListFormat('pt-BR');

export type HorarioDoCompromisso = Pick<CompromissoInput, 'data' | 'hora'> & { id: string | null };

export function conflitosDe(itens: readonly ItemAgenda[], alvo: HorarioDoCompromisso): ItemAgenda[] {
  if (!alvo.hora) return [];
  const minutos = minutosDoDia(alvo.hora);
  const ehOProprio = (i: ItemAgenda) => i.compromissoId !== null && i.compromissoId === alvo.id;
  return itens.filter(
    (i) =>
      TIPOS_QUE_OCUPAM.includes(i.tipo) &&
      !i.concluido &&
      !ehOProprio(i) &&
      i.data === alvo.data &&
      i.hora !== null &&
      Math.abs(minutosDoDia(i.hora) - minutos) < MINUTOS_DE_CONFLITO,
  );
}

export function avisoDeConflito(conflitos: readonly ItemAgenda[], repete: boolean): string | null {
  if (conflitos.length === 0) return null;
  const quais = emLista.format(conflitos.map((i) => `"${i.titulo}" às ${hora(i.hora)}`));
  return `${repete ? 'Na primeira data, perto' : 'Perto'} desse horário já tem ${quais}.`;
}
