import { agendaService } from '../../../services/agenda';
import type { ItemAgenda } from '../../../types/agenda';
import { diaMes, plural, lista, diasAte } from './comum';
import { PRIORIDADE } from '../../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../../types/avisos';

export const DIAS_AGENDA_A_FRENTE = 7;
export const DIAS_AGENDA_ATRAS = 7;

const horaCurta = (h: string | null) => (h ? ` às ${h.slice(0, 5)}` : '');

export function avisosAgenda(itens: ItemAgenda[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  const meus = itens.filter((i) => i.tipo === 'COMPROMISSO' && !i.concluido && i.compromissoId);
  const ordenar = (a: ItemAgenda, b: ItemAgenda) =>
    a.data.localeCompare(b.data) || (a.hora ?? '').localeCompare(b.hora ?? '');

  meus
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return d === 0 || d === 1;
    })
    .sort(ordenar)
    .forEach((i) => {
      const d = diasAte(i.data, agora);
      out.push({
        id: `agenda-${i.compromissoId}`,
        icone: 'agenda',
        tom: d === 0 ? 'ruim' : 'info',
        prioridade: d === 0 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
        link: '/agenda',
        titulo: `${d === 0 ? 'Hoje' : 'Amanhã'}${horaCurta(i.hora)}: ${i.titulo}`,
        texto: i.local ? `Em ${i.local}.` : 'Compromisso da sua agenda.',
        acao:
          d === 0 && (!i.repeticao || i.repeticao === 'NAO')
            ? { rotulo: 'Feito', executar: () => agendaService.concluir(i.compromissoId!, true) }
            : undefined,
      });
    });

  const semana = meus
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return d >= 2 && d <= DIAS_AGENDA_A_FRENTE;
    })
    .sort(ordenar);
  if (semana.length > 0) {
    out.push({
      id: 'agenda-semana',
      icone: 'agenda',
      tom: 'neutro',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/agenda',
      titulo:
        semana.length === 1
          ? `${semana[0].titulo} em ${diaMes(semana[0].data)}`
          : `${semana.length} compromissos nos próximos ${DIAS_AGENDA_A_FRENTE} dias`,
      texto: lista(semana.map((i) => `${i.titulo} ${diaMes(i.data)}${horaCurta(i.hora)}`)),
    });
  }

  // Compromisso que se repete não é marcado como feito (a API recusa): cada data passada não é pendência.
  const passados = meus.filter(
    (i) => (!i.repeticao || i.repeticao === 'NAO') && diasAte(i.dataFim ?? i.data, agora) < 0,
  );
  if (passados.length > 0) {
    out.push({
      id: 'agenda-passados',
      icone: 'agenda',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/agenda',
      titulo: `${passados.length} ${plural(passados.length, 'compromisso passou', 'compromissos passaram')} sem marcar como feito`,
      texto: `${lista(passados.sort(ordenar).map((i) => `${i.titulo} (${diaMes(i.data)})`))}. Marque na Agenda.`,
    });
  }

  itens
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return i.tipo === 'GOOGLE' && (d === 0 || d === 1);
    })
    .sort(ordenar)
    .forEach((i) => {
      const d = diasAte(i.data, agora);
      out.push({
        id: `agenda-${i.chave}-${i.data}`,
        icone: 'agenda',
        tom: d === 0 ? 'info' : 'neutro',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/agenda',
        titulo: `${d === 0 ? 'Hoje' : 'Amanhã'}${horaCurta(i.hora)}: ${i.titulo}`,
        texto: i.local ? `Em ${i.local}. Do Google Agenda.` : 'Do Google Agenda.',
      });
    });

  const feriados = itens
    .filter((i) => {
      const d = diasAte(i.data, agora);
      return i.tipo === 'FERIADO' && d >= 0 && d <= DIAS_AGENDA_A_FRENTE;
    })
    .sort(ordenar);
  if (feriados.length > 0) {
    const d = diasAte(feriados[0].data, agora);
    out.push({
      id: 'agenda-feriados',
      icone: 'agenda',
      tom: 'bom',
      prioridade: PRIORIDADE.curiosidade,
      link: '/agenda',
      titulo:
        feriados.length === 1
          ? `${d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : diaMes(feriados[0].data)}: ${feriados[0].titulo}`
          : `${feriados.length} feriados e datas nos próximos ${DIAS_AGENDA_A_FRENTE} dias`,
      texto:
        feriados.length === 1
          ? 'Feriado ou data comemorativa.'
          : lista(feriados.map((i) => `${i.titulo} ${diaMes(i.data)}`)),
    });
  }

  itens
    .filter((i) => i.tipo === 'MESVERSARIO' && diasAte(i.data, agora) === 0)
    .forEach((i) =>
      out.push({
        id: `agenda-${i.chave}`,
        icone: 'crianca',
        tom: 'bom',
        prioridade: PRIORIDADE.curiosidade,
        link: i.link,
        titulo: `Hoje: ${i.titulo}`,
        texto: 'Dia da foto do álbum.',
      }),
    );
  return out;
}
