import { describe, expect, it } from 'vitest';
import type { Crianca, Foto } from '../../types/crescimento';
import {
  dadosDaCrianca,
  formDaCrianca,
  medidasInvalidas,
  nomeConfere,
  podeSalvarCrianca,
  sexoDe,
  type FormDaCrianca,
} from './fichaDaCrianca';

const crianca = (campos: Partial<Crianca> = {}) =>
  ({
    id: 'c1',
    nome: 'Maria Clara',
    nascimento: '2026-01-10',
    sexo: 'F',
    idadeGestacionalSemanas: 38.5,
    pesoNascerKg: 3.25,
    comprimentoNascerCm: 49,
    perimetroNascerCm: null,
    foto: null,
    ...campos,
  }) as Crianca;

const foto = (id: string) => ({ id }) as Foto;

const formCheio: FormDaCrianca = {
  nome: 'Ana',
  nascimento: '2026-02-01',
  sexo: 'M',
  semanas: '39',
  peso: '3,1',
  comprimento: '',
  perimetro: '34,5',
};

describe('formDaCrianca', () => {
  it('cadastro novo começa vazio, como menina', () => {
    expect(formDaCrianca(null)).toEqual({
      nome: '',
      nascimento: '',
      sexo: 'F',
      semanas: '',
      peso: '',
      comprimento: '',
      perimetro: '',
    });
  });

  it('edição traz os dados com vírgula e vazio no que falta', () => {
    expect(formDaCrianca(crianca())).toEqual({
      nome: 'Maria Clara',
      nascimento: '2026-01-10',
      sexo: 'F',
      semanas: '38,5',
      peso: '3,25',
      comprimento: '49',
      perimetro: '',
    });
  });
});

describe('medidasInvalidas e podeSalvarCrianca', () => {
  it('números com vírgula e campos vazios valem', () => {
    expect(medidasInvalidas(formCheio)).toEqual({ semanas: false, peso: false, comprimento: false, perimetro: false });
    expect(podeSalvarCrianca(formCheio)).toBe(true);
  });

  it('texto que não é número marca o campo e impede salvar', () => {
    const form = { ...formCheio, peso: 'três' };
    expect(medidasInvalidas(form).peso).toBe(true);
    expect(podeSalvarCrianca(form)).toBe(false);
  });

  it('sem nome ou sem nascimento não salva', () => {
    expect(podeSalvarCrianca({ ...formCheio, nome: '   ' })).toBe(false);
    expect(podeSalvarCrianca({ ...formCheio, nascimento: '' })).toBe(false);
  });
});

describe('dadosDaCrianca', () => {
  it('converte as medidas e manda a última foto escolhida na edição', () => {
    expect(dadosDaCrianca(formCheio, crianca(), [foto('f1'), foto('f2')])).toEqual({
      nome: 'Ana',
      nascimento: '2026-02-01',
      sexo: 'M',
      idadeGestacionalSemanas: 39,
      pesoNascerKg: 3.1,
      comprimentoNascerCm: null,
      perimetroNascerCm: 34.5,
      fotoId: 'f2',
    });
  });

  it('edição sem foto tira a foto de perfil', () => {
    expect(dadosDaCrianca(formCheio, crianca(), []).fotoId).toBeNull();
  });

  it('cadastro novo não manda foto', () => {
    expect(dadosDaCrianca(formCheio, null, [foto('f1')]).fotoId).toBeNull();
  });
});

describe('nomeConfere', () => {
  it('confere sem diferença de maiúsculas e espaços', () => {
    expect(nomeConfere('  maria clara ', crianca())).toBe(true);
  });

  it('nome diferente ou sem criança não confere', () => {
    expect(nomeConfere('Maria', crianca())).toBe(false);
    expect(nomeConfere('', null)).toBe(false);
  });
});

describe('sexoDe', () => {
  it('reconhece menino e trata o resto como menina', () => {
    expect(sexoDe('M')).toBe('M');
    expect(sexoDe('F')).toBe('F');
    expect(sexoDe('x')).toBe('F');
  });
});
