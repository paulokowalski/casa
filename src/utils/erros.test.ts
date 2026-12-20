import { describe, expect, it } from 'vitest';
import { ERRO_PADRAO, mensagemDoErro } from './erros';

describe('mensagemDoErro', () => {
  it('usa a mensagem do Error', () => {
    expect(mensagemDoErro(new Error('Cartão não encontrado'))).toBe('Cartão não encontrado');
  });

  it('Error sem mensagem cai no texto padrão', () => {
    expect(mensagemDoErro(new Error(''))).toBe(ERRO_PADRAO);
  });

  it('o que não é Error cai no texto padrão ou no texto da tela', () => {
    expect(mensagemDoErro('falhou')).toBe(ERRO_PADRAO);
    expect(mensagemDoErro(undefined, 'Não foi possível salvar.')).toBe('Não foi possível salvar.');
  });
});
