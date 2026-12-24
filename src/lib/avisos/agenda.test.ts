import { describe, expect, it } from 'vitest';
import type { ItemAgenda } from '../../types/agenda';
import { diasAte } from './comum';
import { avisosAgenda, compromissosParaTras } from './agenda';
import { PRIORIDADE } from '../prioridadeDosAvisos';

const AGORA = new Date(2026, 11, 7, 9);

function item(campos: Partial<ItemAgenda> = {}): ItemAgenda {
  return {
    chave: 'c1',
    tipo: 'COMPROMISSO',
    data: '2026-12-07',
    hora: null,
    titulo: 'Dentista',
    detalhe: null,
    local: null,
    valor: null,
    concluido: false,
    compromissoId: 'c1',
    alerta: null,
    link: '/agenda',
    dataFim: null,
    repeticao: 'NAO',
    ...campos,
  };
}

const ids = (itens: ItemAgenda[], agora = AGORA) => avisosAgenda(itens, agora).map((a) => a.id);

describe('diasAte', () => {
  it('conta dias de calendário, inclusive na virada do ano', () => {
    expect(diasAte('2026-12-07', new Date(2026, 11, 7, 23, 59))).toBe(0);
    expect(diasAte('2027-01-01', new Date(2026, 11, 31, 23, 59))).toBe(1);
    expect(diasAte('2026-12-31T10:00', new Date(2027, 0, 2))).toBe(-2);
  });
});

describe('compromissosParaTras', () => {
  const chaves = (itens: ItemAgenda[]) => compromissosParaTras(itens, AGORA).map((i) => i.chave);

  it('os meus em aberto de ontem até 30 dias atrás, do mais antigo para o mais novo', () => {
    expect(
      chaves([
        item({ chave: 'hoje', data: '2026-12-07' }),
        item({ chave: 'ontem-tarde', data: '2026-12-06', hora: '15:00:00' }),
        item({ chave: 'ontem-cedo', data: '2026-12-06', hora: '09:00:00' }),
        item({ chave: 'trinta', data: '2026-11-07' }),
        item({ chave: 'trinta-e-um', data: '2026-11-06' }),
      ]),
    ).toEqual(['trinta', 'ontem-cedo', 'ontem-tarde']);
  });

  it('o de vários dias conta e se ordena pelo último dia', () => {
    expect(
      chaves([
        item({ chave: 'de-um-dia', data: '2026-11-15' }),
        item({ chave: 'terminou', data: '2026-10-01', dataFim: '2026-11-20' }),
        item({ chave: 'em-andamento', data: '2026-12-01', dataFim: '2026-12-07' }),
      ]),
    ).toEqual(['de-um-dia', 'terminou']);
  });

  it('feito, que se repete ou de outra origem não entra', () => {
    const ontem = { data: '2026-12-06' };
    expect(
      chaves([
        item({ ...ontem, concluido: true }),
        item({ ...ontem, repeticao: 'SEMANAL' }),
        item({ ...ontem, tipo: 'CONTA', compromissoId: null }),
        item({ ...ontem, tipo: 'GOOGLE', compromissoId: null }),
      ]),
    ).toEqual([]);
  });

  it('não muda a ordem da lista recebida', () => {
    const lista = [item({ chave: 'b', data: '2026-12-06' }), item({ chave: 'a', data: '2026-12-01' })];
    compromissosParaTras(lista, AGORA);
    expect(lista.map((i) => i.chave)).toEqual(['b', 'a']);
  });
});

describe('avisosAgenda', () => {
  it('compromisso de hoje é urgente', () => {
    const [aviso] = avisosAgenda([item({ hora: '14:30:00', local: 'Centro' })], AGORA);
    expect(aviso).toMatchObject({ id: 'agenda-c1', prioridade: PRIORIDADE.urgente, titulo: 'Hoje às 14:30: Dentista' });
    expect(aviso.texto).toBe('Em Centro.');
  });

  it('compromisso que se repete não vira pendência quando a data passa', () => {
    const ontem = { data: '2026-12-06' };
    expect(ids([item({ ...ontem, repeticao: 'MENSAL' })])).toEqual([]);
    expect(ids([item({ ...ontem, repeticao: null })])).toEqual(['agenda-passados']);
  });

  it('compromisso de vários dias só passou depois do último dia', () => {
    const viagem = item({ data: '2026-12-05', dataFim: '2026-12-08', titulo: 'Viagem' });
    expect(ids([viagem])).toEqual([]);
    expect(ids([viagem], new Date(2026, 11, 9))).toEqual(['agenda-passados']);
  });

  it('pendência abre a programação de hoje e vale por 30 dias', () => {
    const [aviso] = avisosAgenda([item({ data: '2026-11-07' })], AGORA);
    expect(aviso).toMatchObject({
      id: 'agenda-passados',
      link: '/agenda?visao=programacao&dia=hoje',
      titulo: '1 compromisso passou sem marcar como feito',
    });
    expect(ids([item({ data: '2026-11-06' })])).toEqual([]);
  });

  it('feito ou de outro tipo não conta como pendência', () => {
    expect(ids([item({ data: '2026-12-01', concluido: true })])).toEqual([]);
    expect(ids([item({ data: '2026-12-01', tipo: 'CONTA', compromissoId: null })])).toEqual([]);
  });

  it('junta os da semana num aviso só', () => {
    const avisos = avisosAgenda(
      [
        item({ chave: 'a', compromissoId: 'a', data: '2026-12-10' }),
        item({ chave: 'b', compromissoId: 'b', data: '2026-12-14' }),
      ],
      AGORA,
    );
    expect(avisos.map((a) => a.id)).toEqual(['agenda-semana']);
    expect(avisos[0].titulo).toBe('2 compromissos nos próximos 7 dias');
    expect(ids([item({ data: '2026-12-15' })])).toEqual([]);
  });

  it('feriados dos próximos 7 dias: um pelo nome, vários juntos', () => {
    const natal = item({
      tipo: 'FERIADO',
      compromissoId: null,
      chave: 'natal',
      data: '2026-12-08',
      titulo: 'Feriado X',
    });
    expect(avisosAgenda([natal], AGORA)[0]).toMatchObject({ id: 'agenda-feriados', titulo: 'Amanhã: Feriado X' });
    const outro = { ...natal, chave: 'y', data: '2026-12-12', titulo: 'Feriado Y' };
    expect(avisosAgenda([natal, outro], AGORA)[0].texto).toBe('Feriado X 08/12, Feriado Y 12/12');
    expect(ids([{ ...natal, data: '2026-12-25' }])).toEqual([]);
  });

  it('evento do Google de amanhã é só informativo', () => {
    const [aviso] = avisosAgenda(
      [item({ tipo: 'GOOGLE', compromissoId: null, chave: 'g1', data: '2026-12-08', hora: '08:00' })],
      AGORA,
    );
    expect(aviso).toMatchObject({ id: 'agenda-g1-2026-12-08', tom: 'neutro', titulo: 'Amanhã às 08:00: Dentista' });
  });
});
