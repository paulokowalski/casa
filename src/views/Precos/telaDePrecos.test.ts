import { describe, expect, it } from 'vitest';
import {
  avisoDoRobo,
  mensagemDaPausa,
  mensagemDoSalvo,
  pontosDoGrafico,
  rodapeDoAgora,
  rodapeDoMenor,
  subtituloDosPrecos,
} from './telaDePrecos';
import { formatDateTimeBR } from '../../utils/format';
import type { OfertaPreco } from '../../types/precos';

const oferta = (campos: Partial<OfertaPreco> = {}): OfertaPreco => ({
  em: '2026-12-10T12:00:00Z',
  preco: 900,
  loja: 'Loja A',
  fonte: 'Buscapé',
  titulo: null,
  url: null,
  ...campos,
});

describe('subtituloDosPrecos', () => {
  it('diz quando foi a última busca e de quanto em quanto tempo o robô busca', () => {
    expect(subtituloDosPrecos({ geradoEm: '2026-12-10T12:00:00Z', intervaloHoras: 6 })).toBe(
      `Última busca ${formatDateTimeBR('2026-12-10T12:00:00Z')} · a cada 6 h no Buscapé, na KaBuM! e na Eneba`,
    );
  });

  it('sem intervalo conhecido mostra interrogação', () => {
    expect(subtituloDosPrecos({ geradoEm: '2026-12-10T12:00:00Z', intervaloHoras: null })).toContain('a cada ? h');
  });

  it('sem busca nenhuma explica o que é a tela', () => {
    expect(subtituloDosPrecos({ geradoEm: null, intervaloHoras: 6 })).toBe('Histórico de preços do robô de preços');
    expect(subtituloDosPrecos(null)).toBe('Histórico de preços do robô de preços');
  });
});

describe('avisoDoRobo', () => {
  it('avisa do robô parado depois de já ter gravado', () => {
    expect(avisoDoRobo({ desatualizado: true, geradoEm: '2026-12-10T12:00:00Z' })).toBe(
      'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.',
    );
  });

  it('avisa do robô que nunca gravou', () => {
    expect(avisoDoRobo({ desatualizado: true, geradoEm: null })).toBe(
      'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.',
    );
  });

  it('com o robô em dia não avisa nada', () => {
    expect(avisoDoRobo({ desatualizado: false, geradoEm: null })).toBeNull();
    expect(avisoDoRobo(null)).toBeNull();
  });
});

describe('rodapés do resumo', () => {
  it('o agora mostra loja, fonte e quando', () => {
    expect(rodapeDoAgora(oferta())).toBe(`Loja A (Buscapé) · ${formatDateTimeBR('2026-12-10T12:00:00Z')}`);
  });

  it('o menor mostra loja e quando', () => {
    expect(rodapeDoMenor(oferta())).toBe(`Loja A em ${formatDateTimeBR('2026-12-10T12:00:00Z')}`);
  });

  it('loja desconhecida vira interrogação', () => {
    expect(rodapeDoAgora(oferta({ loja: null }))).toMatch(/^\? \(Buscapé\)/);
    expect(rodapeDoMenor(oferta({ loja: null }))).toMatch(/^\? em /);
  });
});

describe('pontosDoGrafico', () => {
  it('converte a data em milissegundos e mantém preço e loja', () => {
    expect(pontosDoGrafico([{ em: '2026-12-10T12:00:00Z', preco: 900, loja: null }])).toEqual([
      { t: Date.parse('2026-12-10T12:00:00Z'), preco: 900, loja: null },
    ]);
  });

  it('sem pontos fica vazio', () => {
    expect(pontosDoGrafico([])).toEqual([]);
  });
});

describe('mensagens', () => {
  it('pausar e voltar a monitorar', () => {
    expect(mensagemDaPausa({ nome: 'Console', ativo: true })).toBe('"Console" pausado.');
    expect(mensagemDaPausa({ nome: 'Console', ativo: false })).toBe('"Console" voltou a ser monitorado.');
  });

  it('salvar um produto editado ou cadastrar um novo', () => {
    expect(mensagemDoSalvo({ nome: 'Console' })).toBe('"Console" salvo.');
    expect(mensagemDoSalvo(null)).toBe('Produto cadastrado. O robô já começa a buscar.');
  });
});
