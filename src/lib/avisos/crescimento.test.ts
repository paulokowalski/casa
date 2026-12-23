import { describe, expect, it } from 'vitest';
import type { Compromisso, Resumo } from '../../types/crescimento';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { avisosCrescimento } from './crescimento';

const AGORA = new Date(2026, 11, 22, 12);

const resumo = (campos: Partial<Resumo> = {}) =>
  ({ criancaId: 'c1', proximaConsulta: null, alertas: [], ...campos }) as unknown as Resumo;

const vacinas = (data: string, nomes: string[], atrasado = true): Compromisso => ({
  tipo: 'VACINA',
  data,
  dias: -10,
  atrasado,
  titulo: nomes.length === 1 ? `Vacina: ${nomes[0]}` : `${nomes.length} vacinas`,
  detalhe: nomes.join(', '),
  referencias: nomes,
  hora: null,
  realizada: false,
});

const avisos = (agenda: Compromisso[], r = resumo(), podeEditar = true) =>
  avisosCrescimento([{ nome: 'Fulana Teste', podeEditar, resumo: r, vacinas: agenda }], AGORA);

describe('avisosCrescimento', () => {
  it('soma as vacinas atrasadas da criança num aviso urgente, com a mais antiga', () => {
    const [aviso, ...outros] = avisos([vacinas('2026-10-05', ['A', 'B']), vacinas('2026-09-03', ['C'])]);
    expect(outros).toEqual([]);
    expect(aviso).toMatchObject({
      id: 'crescimento-vacinas-c1',
      titulo: 'Fulana: 3 vacinas atrasadas',
      prioridade: PRIORIDADE.urgente,
      link: '/crescimento?c=c1&aba=vacinas',
    });
    expect(aviso.texto).toContain('03/09');
  });

  it('uma vacina só aparece pelo nome', () => {
    expect(avisos([vacinas('2026-10-05', ['Vacina X (1ª dose)'])])[0]).toMatchObject({
      titulo: 'Fulana: vacina atrasada',
      texto: 'Vacina X (1ª dose), prevista para 05/10.',
    });
  });

  it('vacina ainda no prazo não avisa', () => {
    expect(avisos([vacinas('2027-01-05', ['A'], false)])).toEqual([]);
  });

  it('de 7 dias antes até um dia antes avisa em azul quando é', () => {
    const [aviso, ...outros] = avisos([vacinas('2026-12-29', ['A', 'B'], false)]);
    expect(outros).toEqual([]);
    expect(aviso).toMatchObject({
      id: 'crescimento-vacinas-proximas-c1',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/crescimento?c=c1&aba=vacinas',
      titulo: 'Fulana: 2 vacinas em 7 dias',
      texto: 'Previstas para 29/12.',
    });
    expect(avisos([vacinas('2026-12-23', ['A'], false)])[0].titulo).toBe('Fulana: vacina amanhã');
    expect(avisos([vacinas('2026-12-30', ['A'], false)])).toEqual([]);
  });

  it('do dia até virar atrasada avisa em azul para tomar agora', () => {
    expect(avisos([vacinas('2026-12-22', ['Vacina X (1ª dose)'], false)])[0]).toMatchObject({
      tom: 'info',
      titulo: 'Fulana: vacina para tomar agora',
      texto: 'Vacina X (1ª dose), prevista para 22/12.',
    });
    expect(avisos([vacinas('2026-12-01', ['A', 'B', 'C'], false)])[0].titulo).toBe(
      'Fulana: 3 vacinas para tomar agora',
    );
  });

  it('várias para tomar agora: a data é a da mais antiga, ou a de todas quando é hoje', () => {
    expect(avisos([vacinas('2026-12-01', ['A', 'B'], false)])[0].texto).toBe(
      'A mais antiga estava prevista para 01/12. Se já tomou, registre em Vacinas.',
    );
    expect(avisos([vacinas('2026-12-22', ['A', 'B'], false)])[0].texto).toBe('Previstas para 22/12.');
  });

  it('com várias datas fala da mais perto', () => {
    const lista = avisos([vacinas('2026-12-28', ['B'], false), vacinas('2026-12-10', ['A'], false)]);
    expect(lista.map((a) => a.titulo)).toEqual(['Fulana: vacina para tomar agora']);
  });

  it('atrasada e próxima são dois avisos, o vermelho primeiro', () => {
    const lista = avisos([vacinas('2026-12-28', ['B'], false), vacinas('2026-09-03', ['A'])]);
    expect(lista.map((a) => a.tom)).toEqual(['ruim', 'info']);
  });

  it('consulta abre as consultas e medida fora do esperado abre as curvas', () => {
    const alertas = [{ nivel: 'ATENCAO', titulo: 'Peso abaixo do esperado' }] as unknown as Resumo['alertas'];
    const lista = avisos([], resumo({ proximaConsulta: '2026-12-23', alertas }));
    expect(lista.map((a) => a.link)).toEqual(['/crescimento?c=c1&aba=consultas', '/crescimento?c=c1&aba=curvas']);
    expect(lista[1].titulo).toBe('Fulana: Peso abaixo do esperado');
  });

  it('consulta com hora diz a hora', () => {
    const [aviso] = avisos([], resumo({ proximaConsulta: '2026-12-23', horaDaProximaConsulta: '14:30:00' }));
    expect(aviso).toMatchObject({
      titulo: 'Consulta de Fulana amanhã às 14:30',
      tom: 'ruim',
      texto: 'Marcada para 23/12.',
    });
  });

  it('consulta que passou sem registro pergunta se aconteceu', () => {
    const passou = resumo({ consultaSemRegistro: '2026-12-20' });
    expect(avisos([], passou)).toEqual([
      {
        id: 'crescimento-consulta-passou-c1-2026-12-20',
        tom: 'info',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/crescimento?c=c1&aba=consultas',
        titulo: 'A consulta de Fulana de 20/12 aconteceu?',
        texto: 'Registre no diário, remarque ou diga que não aconteceu.',
      },
    ]);
  });

  it('quem só pode ver não recebe a pergunta que não consegue responder', () => {
    expect(avisos([], resumo({ consultaSemRegistro: '2026-12-20' }), false)).toEqual([]);
  });
});
