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
});

const avisos = (agenda: Compromisso[], r = resumo()) =>
  avisosCrescimento([{ nome: 'Fulana Teste', resumo: r, vacinas: agenda }], AGORA);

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

  it('consulta abre o diário e medida fora do esperado abre as curvas', () => {
    const alertas = [{ nivel: 'ATENCAO', titulo: 'Peso abaixo do esperado' }] as unknown as Resumo['alertas'];
    const lista = avisos([], resumo({ proximaConsulta: '2026-12-23', alertas }));
    expect(lista.map((a) => a.link)).toEqual(['/crescimento?c=c1&aba=diario', '/crescimento?c=c1&aba=curvas']);
    expect(lista[1].titulo).toBe('Fulana: Peso abaixo do esperado');
  });
});
