import { describe, expect, it } from 'vitest';
import { chartPalette } from '../../styles/tokens';
import { ajudaDoFechamento, corDoCartao, diaDoCartao, mensagemDoSalvo, podeSalvar, textoDosDias } from './cartoes';

describe('corDoCartao', () => {
  it('o mesmo nome sempre dá a mesma cor da paleta', () => {
    expect(corDoCartao('NUBANK')).toBe(corDoCartao('NUBANK'));
    expect(chartPalette).toContain(corDoCartao('NUBANK'));
  });

  it('nome vazio também tem cor', () => {
    expect(corDoCartao('')).toBe(chartPalette[0]);
  });
});

describe('diaDoCartao', () => {
  it('vazio fica sem dia', () => {
    expect(diaDoCartao('')).toEqual({ dia: null, valido: true });
  });

  it('aceita de 1 a 31', () => {
    expect(diaDoCartao('1')).toEqual({ dia: 1, valido: true });
    expect(diaDoCartao('31')).toEqual({ dia: 31, valido: true });
  });

  it('recusa fora do mês e dia quebrado', () => {
    expect(diaDoCartao('0').valido).toBe(false);
    expect(diaDoCartao('32').valido).toBe(false);
    expect(diaDoCartao('10.5').valido).toBe(false);
  });
});

describe('podeSalvar', () => {
  it('precisa de nome e dias válidos, e não pode estar salvando', () => {
    expect(podeSalvar({ nome: 'INTER', diasValidos: true, ocupado: false })).toBe(true);
    expect(podeSalvar({ nome: '   ', diasValidos: true, ocupado: false })).toBe(false);
    expect(podeSalvar({ nome: 'INTER', diasValidos: false, ocupado: false })).toBe(false);
    expect(podeSalvar({ nome: 'INTER', diasValidos: true, ocupado: true })).toBe(false);
  });
});

describe('textos', () => {
  it('dias do cartão', () => {
    expect(textoDosDias({ diaFechamento: 25, diaVencimento: 5 })).toBe('Fecha dia 25 · Vence dia 5');
    expect(textoDosDias({ diaFechamento: null, diaVencimento: 10 })).toBe('Vence dia 10');
    expect(textoDosDias({ diaFechamento: 25, diaVencimento: null })).toBe(
      'Fecha dia 25 · Sem vencimento: fora da agenda',
    );
    expect(textoDosDias({ diaFechamento: null, diaVencimento: null })).toBe('Sem vencimento: fora da agenda');
  });

  it('ajuda do fechamento', () => {
    expect(ajudaDoFechamento(diaDoCartao(''), 5)).toBe('Vazio: a 1ª parcela cai no mês seguinte ao da compra');
    expect(ajudaDoFechamento(diaDoCartao('25'), 5)).toBe(
      'Compra a partir desse dia vai para a fatura seguinte. Vale só para compras novas',
    );
    expect(ajudaDoFechamento(diaDoCartao('25'), null)).toBe('Preencha também o vencimento para o cálculo valer');
    expect(ajudaDoFechamento(diaDoCartao('32'), 5)).toBe('De 1 a 31');
  });

  it('mensagem ao salvar ou cadastrar', () => {
    expect(mensagemDoSalvo(true)).toBe('Cartão salvo.');
    expect(mensagemDoSalvo(false)).toBe('Cartão cadastrado.');
  });
});
