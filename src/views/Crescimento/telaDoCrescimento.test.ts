import { describe, expect, it } from 'vitest';
import type { Crianca, Familia } from '../../types/crescimento';
import {
  parametrosDaAba,
  abaDaUrl,
  indicadorDaUrl,
  comCrianca,
  comCriancasDaFamilia,
  comFamilia,
  criancaEscolhida,
  familiaDaCrianca,
  idadeNoTitulo,
} from './telaDoCrescimento';

const crianca = (id: string, familiaId = 'f1', campos: Partial<Crianca> = {}) =>
  ({
    id,
    familiaId,
    nome: `Criança ${id}`,
    idade: '3 meses',
    prematuro: false,
    idadeCorrigidaDias: null,
    ...campos,
  }) as Crianca;
const familia = (id: string, nome = `Família ${id}`) => ({ id, nome }) as Familia;

describe('indicadorDaUrl', () => {
  it('abre a medida pedida', () => {
    expect(indicadorDaUrl('COMPRIMENTO')).toBe('COMPRIMENTO');
    expect(indicadorDaUrl('PERIMETRO')).toBe('PERIMETRO');
  });

  it('sem medida ou com uma que não existe abre o peso', () => {
    expect(indicadorDaUrl(null)).toBe('PESO');
    expect(indicadorDaUrl('ALTURA')).toBe('PESO');
    expect(indicadorDaUrl('')).toBe('PESO');
  });
});

describe('abaDaUrl', () => {
  it('aceita uma aba conhecida', () => {
    expect(abaDaUrl('vacinas')).toBe('vacinas');
  });

  it('volta ao início com aba desconhecida ou sem aba', () => {
    expect(abaDaUrl('outra')).toBe('inicio');
    expect(abaDaUrl(null)).toBe('inicio');
  });
});

describe('criancaEscolhida', () => {
  const criancas = [crianca('a'), crianca('b')];

  it('acha a criança pelo id', () => {
    expect(criancaEscolhida(criancas, 'b')?.id).toBe('b');
  });

  it('id desconhecido ou ausente fica com a primeira', () => {
    expect(criancaEscolhida(criancas, 'x')?.id).toBe('a');
    expect(criancaEscolhida(criancas, null)?.id).toBe('a');
  });

  it('sem crianças não há escolhida', () => {
    expect(criancaEscolhida([], 'a')).toBeNull();
  });
});

describe('familiaDaCrianca', () => {
  const familias = [familia('f1'), familia('f2')];

  it('é a família da criança', () => {
    expect(familiaDaCrianca(familias, crianca('a', 'f2'))?.id).toBe('f2');
  });

  it('sem criança ou com família desconhecida fica com a primeira', () => {
    expect(familiaDaCrianca(familias, null)?.id).toBe('f1');
    expect(familiaDaCrianca(familias, crianca('a', 'fx'))?.id).toBe('f1');
  });

  it('sem famílias não há família', () => {
    expect(familiaDaCrianca([], null)).toBeNull();
  });
});

describe('idadeNoTitulo', () => {
  it('mostra só a idade de quem não é prematuro', () => {
    expect(idadeNoTitulo(crianca('a'))).toBe('3 meses');
  });

  it('avisa da idade corrigida do prematuro', () => {
    expect(idadeNoTitulo(crianca('a', 'f1', { prematuro: true, idadeCorrigidaDias: 60 }))).toBe(
      '3 meses · prematuro (curvas e marcos pela idade corrigida)',
    );
  });

  it('prematuro sem idade corrigida mostra só a idade', () => {
    expect(idadeNoTitulo(crianca('a', 'f1', { prematuro: true, idadeCorrigidaDias: null }))).toBe('3 meses');
  });
});

describe('dados da tela', () => {
  const dados = { familias: [familia('f1'), familia('f2')], criancas: [crianca('a', 'f1'), crianca('b', 'f2')] };

  it('comCriancasDaFamilia troca só as crianças daquela família', () => {
    const novo = comCriancasDaFamilia(dados, 'f1', [crianca('c', 'f1')]);
    expect(novo?.criancas.map((c) => c.id)).toEqual(['b', 'c']);
    expect(dados.criancas.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('comCrianca troca a criança salva e inclui a nova', () => {
    expect(comCrianca(dados, crianca('a', 'f1', { nome: 'Nome Novo' }))?.criancas.map((c) => c.nome)).toEqual([
      'Criança b',
      'Nome Novo',
    ]);
    expect(comCrianca(dados, crianca('z'))?.criancas).toHaveLength(3);
  });

  it('comFamilia troca a família de mesmo id', () => {
    expect(comFamilia(dados, familia('f2', 'Outra'))?.familias.map((f) => f.nome)).toEqual(['Família f1', 'Outra']);
  });

  it('sem dados continua sem dados', () => {
    expect(comCriancasDaFamilia(null, 'f1', [])).toBeNull();
    expect(comCrianca(null, crianca('a'))).toBeNull();
    expect(comFamilia(null, familia('f1'))).toBeNull();
  });
});

describe('parametrosDaAba', () => {
  const atuais = () => new URLSearchParams('c=c1&aba=curvas&medida=COMPRIMENTO');
  const naCurva = { aba: 'curvas' as const, criancaId: 'c1' };

  it('na mesma aba e na mesma criança mantém a medida escolhida', () => {
    expect(parametrosDaAba(atuais(), naCurva, { aba: 'curvas', criancaId: 'c1' }).get('medida')).toBe('COMPRIMENTO');
  });

  it('ao ir para outra aba tira a medida', () => {
    const p = parametrosDaAba(atuais(), naCurva, { aba: 'marcos', criancaId: 'c1' });
    expect(p.get('aba')).toBe('marcos');
    expect(p.has('medida')).toBe(false);
  });

  it('ao trocar de criança tira a medida', () => {
    const p = parametrosDaAba(atuais(), naCurva, { aba: 'curvas', criancaId: 'c2' });
    expect(p.get('c')).toBe('c2');
    expect(p.has('medida')).toBe(false);
  });

  it('a medida pedida vale mais que a anterior', () => {
    expect(
      parametrosDaAba(atuais(), naCurva, { aba: 'curvas', criancaId: 'c1', medida: 'PERIMETRO' }).get('medida'),
    ).toBe('PERIMETRO');
  });

  it('sem criança não grava o parâmetro c e não mexe nos outros', () => {
    const p = parametrosDaAba(new URLSearchParams('x=1'), { aba: 'inicio' }, { aba: 'curvas', medida: 'PESO' });
    expect(p.has('c')).toBe(false);
    expect(p.get('x')).toBe('1');
    expect(p.get('medida')).toBe('PESO');
  });
});
