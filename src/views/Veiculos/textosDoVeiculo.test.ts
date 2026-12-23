import { describe, expect, it } from 'vitest';
import type { VariacaoFipe } from '../../lib/veiculos/historicoFipe';
import {
  avisoDeAtraso,
  mensagemDoSalvo,
  rodapeDaVariacao,
  rodapeDoHistorico,
  rodapeDoValor,
  textoDaFicha,
  tituloDaVariacao,
} from './textosDoVeiculo';

const variacao = (campos: Partial<VariacaoFipe> = {}): VariacaoFipe => ({
  meses: 12,
  percentual: -6,
  diferenca: -3000,
  mediaMensal: -250,
  ...campos,
});

const comEspacoComum = (texto: string) => texto.replace(/\u00a0/g, ' ');

describe('tituloDaVariacao', () => {
  it('diz o período que foi comparado', () => {
    expect(tituloDaVariacao(variacao())).toBe('Variação em 12 meses');
    expect(tituloDaVariacao(variacao({ meses: 1 }))).toBe('Variação em 1 mês');
  });

  it('sem comparação não promete período', () => {
    expect(tituloDaVariacao(null)).toBe('Variação');
  });
});

describe('rodapeDaVariacao', () => {
  it('mostra a perda e o ganho em reais com a média por mês', () => {
    expect(comEspacoComum(rodapeDaVariacao(variacao()))).toBe('perdeu R$ 3.000 · R$ 250 por mês');
    expect(comEspacoComum(rodapeDaVariacao(variacao({ diferenca: 1200, mediaMensal: 100 })))).toBe(
      'ganhou R$ 1.200 · R$ 100 por mês',
    );
  });

  it('em um mês só não repete a média', () => {
    expect(comEspacoComum(rodapeDaVariacao(variacao({ meses: 1, diferenca: -500, mediaMensal: -500 })))).toBe(
      'perdeu R$ 500',
    );
  });

  it('sem mudança diz que o valor é o mesmo', () => {
    expect(rodapeDaVariacao(variacao({ diferenca: 0, mediaMensal: 0 }))).toBe('mesmo valor no período');
  });
});

describe('avisoDeAtraso', () => {
  it('avisa com o mês do valor guardado', () => {
    expect(avisoDeAtraso('10/2026', '2026-12-23')).toBe('Valor de 10/2026: a consulta à FIPE está atrasada.');
  });

  it('valor em dia ou ainda sem consulta não tem aviso', () => {
    expect(avisoDeAtraso('12/2026', '2026-12-23')).toBeNull();
    expect(avisoDeAtraso(null, '2026-12-23')).toBeNull();
  });
});

describe('textoDaFicha', () => {
  const NAO_PREENCHIDA = 'Ficha técnica não preenchida.';

  it('sem campos nem observações diz que não foi preenchida', () => {
    expect(textoDaFicha(null, 0)).toBe(NAO_PREENCHIDA);
    expect(textoDaFicha('', 0)).toBe(NAO_PREENCHIDA);
  });

  it('só com observações mostra as observações, sem o aviso', () => {
    expect(textoDaFicha('Pneus novos', 0)).toBe('Pneus novos');
  });

  it('só com campos não mostra texto', () => {
    expect(textoDaFicha(null, 2)).toBeNull();
    expect(textoDaFicha('', 2)).toBeNull();
  });

  it('com campos e observações mostra as observações', () => {
    expect(textoDaFicha('Pneus novos', 2)).toBe('Pneus novos');
  });
});

describe('rodapeDoHistorico', () => {
  it('conta os meses de histórico, no singular quando é um', () => {
    expect(rodapeDoHistorico(1)).toBe('1 mês de histórico');
    expect(rodapeDoHistorico(12)).toBe('12 meses de histórico');
    expect(rodapeDoHistorico(0)).toBe('0 meses de histórico');
  });
});

describe('rodapeDoValor', () => {
  it('mostra o mês de referência ou avisa que ainda não consultou', () => {
    expect(rodapeDoValor('12/2026')).toBe('referência 12/2026');
    expect(rodapeDoValor(null)).toBe('sem consulta ainda');
  });
});

describe('mensagemDoSalvo', () => {
  it('edição confirma que salvou; cadastro avisa da consulta diária', () => {
    expect(mensagemDoSalvo('Gol', true)).toBe('"Gol" salvo.');
    expect(mensagemDoSalvo('Gol', false)).toBe('"Gol" cadastrado. A FIPE é consultada todo dia.');
  });
});
