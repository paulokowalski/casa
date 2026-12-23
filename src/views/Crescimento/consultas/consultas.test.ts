import { describe, expect, it } from 'vitest';
import {
  corpoDaConsulta,
  formDaConsulta,
  marcadaMaisPerto,
  perguntaDaPassada,
  podeSalvarConsulta,
  separarConsultas,
  textoDaConsulta,
} from './consultas';
import type { ConsultaMarcada } from '../../../types/crescimento';

const HOJE = '2026-12-23';

const consulta = (campos: Partial<ConsultaMarcada> = {}): ConsultaMarcada => ({
  id: 'c1',
  data: '2027-01-10',
  hora: null,
  profissional: null,
  retorno: false,
  dias: 18,
  ...campos,
});

describe('separarConsultas', () => {
  it('a de hoje ainda vem, a de ontem já passou', () => {
    const ontem = consulta({ id: 'ontem', dias: -1 });
    const hoje = consulta({ id: 'hoje', dias: 0 });
    expect(separarConsultas([ontem, hoje])).toEqual({ passadas: [ontem], proximas: [hoje] });
    expect(separarConsultas([])).toEqual({ passadas: [], proximas: [] });
  });
});

describe('textos da consulta', () => {
  it('mostra data, hora e profissional só quando existem', () => {
    expect(textoDaConsulta(consulta())).toBe('10 jan 2027');
    expect(textoDaConsulta(consulta({ hora: '14:30:00', profissional: 'UBS' }))).toBe('10 jan 2027 às 14:30 · UBS');
  });

  it('pergunta pela data da que passou', () => {
    expect(perguntaDaPassada(consulta({ data: '2026-12-05' }))).toBe('A consulta de 05/12 aconteceu?');
  });
});

describe('formDaConsulta', () => {
  it('nova começa vazia e a marcada traz os dados', () => {
    expect(formDaConsulta(null)).toEqual({ data: '', hora: '', profissional: '' });
    expect(formDaConsulta(consulta({ hora: '14:30:00', profissional: 'UBS' }))).toEqual({
      data: '2027-01-10',
      hora: '14:30',
      profissional: 'UBS',
    });
  });

  it('a que passou pede uma data nova', () => {
    expect(formDaConsulta(consulta({ data: '2026-12-01', dias: -22, hora: '09:00:00' }))).toMatchObject({
      data: '',
      hora: '09:00',
    });
  });

  it('só salva de hoje em diante', () => {
    const form = (data: string) => ({ data, hora: '', profissional: '' });
    expect(podeSalvarConsulta(form(''), HOJE)).toBe(false);
    expect(podeSalvarConsulta(form('2026-12-22'), HOJE)).toBe(false);
    expect(podeSalvarConsulta(form(HOJE), HOJE)).toBe(true);
  });

  it('campo vazio vai nulo', () => {
    expect(corpoDaConsulta({ data: HOJE, hora: '', profissional: '  ' })).toEqual({
      data: HOJE,
      hora: null,
      profissional: null,
    });
    expect(corpoDaConsulta({ data: HOJE, hora: '08:15', profissional: ' UBS ' })).toEqual({
      data: HOJE,
      hora: '08:15',
      profissional: 'UBS',
    });
  });
});

describe('marcadaMaisPerto', () => {
  it('escolhe a de data mais próxima do registro, antes ou depois', () => {
    const dezembro = consulta({ id: 'dez', data: '2026-12-20' });
    const janeiro = consulta({ id: 'jan', data: '2027-01-10' });
    expect(marcadaMaisPerto([dezembro, janeiro], HOJE)?.id).toBe('dez');
    expect(marcadaMaisPerto([dezembro, janeiro], '2027-01-05')?.id).toBe('jan');
  });

  it('no empate fica a primeira; sem consulta ou sem data não há', () => {
    const antes = consulta({ id: 'antes', data: '2026-12-21' });
    const depois = consulta({ id: 'depois', data: '2026-12-25' });
    expect(marcadaMaisPerto([antes, depois], HOJE)?.id).toBe('antes');
    expect(marcadaMaisPerto([], HOJE)).toBeNull();
    expect(marcadaMaisPerto([antes], '')).toBeNull();
  });
});
