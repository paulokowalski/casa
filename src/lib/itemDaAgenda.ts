import type { ItemAgenda, RepeticaoAgenda } from '../types/agenda';

type ItemQueSeRepete = ItemAgenda & { repeticao: Exclude<RepeticaoAgenda, 'NAO'> };

export const ultimoDia = (i: ItemAgenda) => i.dataFim ?? i.data;

export const seRepete = (i: ItemAgenda): i is ItemQueSeRepete => !!i.repeticao && i.repeticao !== 'NAO';

export const podeMarcar = (i: ItemAgenda) => i.compromissoId !== null && !seRepete(i);
