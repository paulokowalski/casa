import { describe, expect, it } from 'vitest';
import { chartPalette } from '../../styles/tokens';
import { corDoCartao, diaDoVencimento, mensagemDoSalvo, podeSalvar, textoDoVencimento } from './cartoes';

describe('corDoCartao', () => {
  it('o mesmo nome sempre dá a mesma cor da paleta', () => {
    expect(corDoCartao('NUBANK')).toBe(corDoCartao('NUBANK'));
    expect(chartPalette).toContain(corDoCartao('NUBANK'));
  });

  it('nome vazio também tem cor', () => {
    expect(corDoCartao('')).toBe(chartPalette[0]);
  });
});

describe('diaDoVencimento', () => {
  it('vazio fica sem vencimento', () => {
    expect(diaDoVencimento('')).toEqual({ dia: null, valido: true });
  });

  it('aceita de 1 a 31', () => {
    expect(diaDoVencimento('1')).toEqual({ dia: 1, valido: true });
    expect(diaDoVencimento('31')).toEqual({ dia: 31, valido: true });
  });

  it('recusa fora do mês e dia quebrado', () => {
    expect(diaDoVencimento('0').valido).toBe(false);
    expect(diaDoVencimento('32').valido).toBe(false);
    expect(diaDoVencimento('10.5').valido).toBe(false);
  });
});

describe('podeSalvar', () => {
  it('precisa de nome e dia válido, e não pode estar salvando', () => {
    expect(podeSalvar({ nome: 'INTER', diaValido: true, ocupado: false })).toBe(true);
    expect(podeSalvar({ nome: '   ', diaValido: true, ocupado: false })).toBe(false);
    expect(podeSalvar({ nome: 'INTER', diaValido: false, ocupado: false })).toBe(false);
    expect(podeSalvar({ nome: 'INTER', diaValido: true, ocupado: true })).toBe(false);
  });
});

describe('textos', () => {
  it('vencimento do cartão', () => {
    expect(textoDoVencimento(10)).toBe('Vence dia 10');
    expect(textoDoVencimento(null)).toBe('Sem vencimento: fora da agenda');
  });

  it('mensagem ao salvar ou cadastrar', () => {
    expect(mensagemDoSalvo(true)).toBe('Cartão salvo.');
    expect(mensagemDoSalvo(false)).toBe('Cartão cadastrado.');
  });
});
