import { describe, expect, it } from 'vitest';
import type { Marcos } from '../../types/crescimento';
import { avisoDosMarcos, detalheDoAtingido, mostraBrincadeiras, progressoDaFaixa } from './faixasDosMarcos';

function marcos(campos: Partial<Marcos> = {}): Marcos {
  return {
    versaoCatalogo: '1',
    fonte: 'Caderneta',
    idadeDias: 120,
    idadeCorrigida: false,
    faixaAtualId: 'f1',
    marcosAtencao: 0,
    aviso: 'Cada criança tem seu ritmo.',
    faixas: [],
    ...campos,
  };
}

describe('avisoDosMarcos', () => {
  it('sem atenção e sem idade corrigida mostra só o aviso', () => {
    expect(avisoDosMarcos(marcos())).toBe('Cada criança tem seu ritmo.');
  });

  it('conta os marcos de fases anteriores sem registro', () => {
    expect(avisoDosMarcos(marcos({ marcosAtencao: 2 }))).toBe(
      'Cada criança tem seu ritmo. Há 2 marco(s) de fases anteriores sem registro.',
    );
  });

  it('avisa quando a fase segue a idade corrigida', () => {
    expect(avisoDosMarcos(marcos({ marcosAtencao: 1, idadeCorrigida: true }))).toBe(
      'Cada criança tem seu ritmo. Há 1 marco(s) de fases anteriores sem registro. A fase segue a idade corrigida.',
    );
  });
});

describe('progressoDaFaixa', () => {
  it('é a porcentagem dos marcos atingidos', () => {
    expect(progressoDaFaixa({ atingidos: 3, total: 4 })).toBe(75);
    expect(progressoDaFaixa({ atingidos: 4, total: 4 })).toBe(100);
  });

  it('faixa sem marcos fica em zero', () => {
    expect(progressoDaFaixa({ atingidos: 0, total: 0 })).toBe(0);
  });
});

describe('mostraBrincadeiras', () => {
  it('só na fase atual e na próxima', () => {
    expect(mostraBrincadeiras({ situacao: 'ATUAL' })).toBe(true);
    expect(mostraBrincadeiras({ situacao: 'PROXIMA' })).toBe(true);
    expect(mostraBrincadeiras({ situacao: 'PASSADA' })).toBe(false);
    expect(mostraBrincadeiras({ situacao: 'FUTURA' })).toBe(false);
  });
});

describe('detalheDoAtingido', () => {
  it('diz com que idade atingiu e a anotação', () => {
    expect(detalheDoAtingido({ idadeAoAtingir: '3 meses', nota: 'no colo da avó' })).toBe(
      ' · aos 3 meses · no colo da avó',
    );
  });

  it('sem anotação mostra só a idade', () => {
    expect(detalheDoAtingido({ idadeAoAtingir: '3 meses', nota: null })).toBe(' · aos 3 meses');
  });
});
