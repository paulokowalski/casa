import { describe, expect, it } from 'vitest';
import type { Marcos } from '../../types/crescimento';
import {
  avisoAoDesmarcar,
  avisoDosMarcos,
  ajudaDaData,
  correcaoDoPrematuro,
  dataAproximada,
  detalheDoAtingido,
  mostraBrincadeiras,
  pedeConfirmacaoParaDesmarcar,
  podeMarcarAFase,
  progressoDaFaixa,
} from './faixasDosMarcos';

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

describe('depois dos 3 anos', () => {
  it('sem fase atual avisa que a caderneta vai até os 3 anos', () => {
    expect(avisoDosMarcos(marcos({ faixaAtualId: null, marcosAtencao: 3 }))).toBe(
      'Os marcos da caderneta vão até os 3 anos. Cada criança tem seu ritmo. Há 3 marco(s) de fases anteriores sem registro.',
    );
  });
});

describe('detalheDoAtingido sem data', () => {
  it('marcado sem data diz isso, com a anotação se houver', () => {
    expect(detalheDoAtingido({ idadeAoAtingir: null, nota: null })).toBe(' · sem data');
    expect(detalheDoAtingido({ idadeAoAtingir: null, nota: 'antes do cadastro' })).toBe(
      ' · sem data · antes do cadastro',
    );
  });
});

describe('desmarcar', () => {
  it('pede confirmação quando há data ou anotação para perder', () => {
    expect(pedeConfirmacaoParaDesmarcar({ atingidoEm: '2026-05-01', nota: null })).toBe(true);
    expect(pedeConfirmacaoParaDesmarcar({ atingidoEm: null, nota: 'no colo' })).toBe(true);
    expect(pedeConfirmacaoParaDesmarcar({ atingidoEm: null, nota: null })).toBe(false);
  });

  it('diz o que sai junto', () => {
    expect(avisoAoDesmarcar({ atingidoEm: '2026-05-01', nota: 'no colo' })).toBe(
      'A data (1 mai 2026) e a anotação saem junto.',
    );
    expect(avisoAoDesmarcar({ atingidoEm: '2026-05-01', nota: null })).toBe('A data (1 mai 2026) sai junto.');
    expect(avisoAoDesmarcar({ atingidoEm: null, nota: 'no colo' })).toBe('A anotação sai junto.');
  });
});

describe('dataAproximada', () => {
  it('é o fim da fase pela idade', () => {
    expect(dataAproximada('2025-01-10', { fimMeses: 4 }, '2026-12-23')).toBe('2025-05-10');
  });

  it('no fim de um mês curto fica no último dia dele', () => {
    expect(dataAproximada('2025-10-31', { fimMeses: 4 }, '2026-12-23')).toBe('2026-02-28');
  });

  it('nunca passa de hoje', () => {
    expect(dataAproximada('2026-10-01', { fimMeses: 4 }, '2026-12-23')).toBe('2026-12-23');
  });

  it('no prematuro soma a correção, porque a fase segue a idade corrigida', () => {
    expect(dataAproximada('2025-01-10', { fimMeses: 4 }, '2026-12-23', 56)).toBe('2025-07-05');
  });

  it('com a correção também não passa de hoje', () => {
    expect(dataAproximada('2026-08-01', { fimMeses: 4 }, '2026-12-23', 56)).toBe('2026-12-23');
  });
});

describe('podeMarcarAFase', () => {
  it('só a fase que já passou e ainda tem marcos pendentes', () => {
    expect(podeMarcarAFase({ situacao: 'PASSADA', atingidos: 2, total: 4 })).toBe(true);
    expect(podeMarcarAFase({ situacao: 'PASSADA', atingidos: 4, total: 4 })).toBe(false);
    expect(podeMarcarAFase({ situacao: 'ATUAL', atingidos: 0, total: 4 })).toBe(false);
  });
});

describe('correcaoDoPrematuro', () => {
  it('é a diferença entre a idade real e a corrigida', () => {
    expect(correcaoDoPrematuro({ idadeDias: 200, idadeCorrigidaDias: 144 })).toBe(56);
  });

  it('é zero para o prematuro depois dos 2 anos, quando a correção deixa de valer', () => {
    expect(correcaoDoPrematuro({ idadeDias: 800, idadeCorrigidaDias: null })).toBe(0);
  });

  it('é zero para quem nasceu no tempo certo', () => {
    expect(correcaoDoPrematuro({ idadeDias: 200, idadeCorrigidaDias: null })).toBe(0);
  });
});

describe('ajudaDaData', () => {
  it('sem data pede uma aproximada', () => {
    expect(ajudaDaData('', false)).toBe('Informe uma data aproximada.');
    expect(ajudaDaData('', true)).toBe('Informe uma data aproximada.');
  });

  it('na fase que já passou lembra que pode ser aproximada', () => {
    expect(ajudaDaData('2026-05-01', true)).toBe('Pode ser uma data aproximada.');
  });

  it('na fase atual não mostra ajuda', () => {
    expect(ajudaDaData('2026-05-01', false)).toBeUndefined();
  });
});
