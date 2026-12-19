import { describe, expect, it } from 'vitest';
import { maskCurrencyInput } from '../../utils/format';
import { mensagemDaAntecipacao, mensagemDaExclusao, mesDaCompetencia, valorSemSinal } from './dialogos';

describe('mesDaCompetencia', () => {
  it('escreve o mês por extenso em minúsculas', () => {
    expect(mesDaCompetencia('2026-03')).toMatch(/^março/);
    expect(mesDaCompetencia('2026-03')).toBe(mesDaCompetencia('2026-03').toLowerCase());
  });

  it('dezembro e janeiro ficam no ano certo', () => {
    expect(mesDaCompetencia('2026-12')).toContain('2026');
    expect(mesDaCompetencia('2027-01')).toContain('2027');
  });
});

describe('mensagemDaExclusao', () => {
  it('encerrar ou apagar', () => {
    expect(mensagemDaExclusao(true)).toBe('Conta encerrada.');
    expect(mensagemDaExclusao(false)).toBe('Conta excluída.');
  });
});

describe('mensagemDaAntecipacao', () => {
  it('singular e plural', () => {
    expect(mensagemDaAntecipacao(1, 'Carro')).toBe('1 parcela antecipada em Carro.');
    expect(mensagemDaAntecipacao(3, 'Carro')).toBe('3 parcelas antecipadas em Carro.');
  });
});

describe('valorSemSinal', () => {
  it('tira o sinal de menos e aplica a máscara de moeda', () => {
    expect(valorSemSinal('-1234')).toBe(maskCurrencyInput('1234'));
    expect(valorSemSinal('1234')).toBe(maskCurrencyInput('1234'));
  });
});
