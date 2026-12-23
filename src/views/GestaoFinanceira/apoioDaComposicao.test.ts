import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../../utils/format';
import { avisoSemRenda, barraDosGrupos, larguraDaFaixa, textoSemClassificacao } from './apoioDaComposicao';

const grupo = (nome: string, valor: number) => ({ nome, valor, itens: [] });

describe('barraDosGrupos', () => {
  it('divide a barra só entre as categorias com gasto', () => {
    const barra = barraDosGrupos([grupo('Casa', 300), grupo('Mercado', 100), grupo('Viagem', -50), grupo('Lazer', 0)]);
    expect(barra.map((g) => [g.nome, g.largura])).toEqual([
      ['Casa', 75],
      ['Mercado', 25],
    ]);
  });

  it('sem gastos não há barra', () => {
    expect(barraDosGrupos([])).toEqual([]);
    expect(barraDosGrupos([grupo('Viagem', -50)])).toEqual([]);
  });
});

describe('larguraDaFaixa', () => {
  it('fica entre 0 e 100%', () => {
    expect(larguraDaFaixa(0.4)).toBe('40%');
    expect(larguraDaFaixa(1.3)).toBe('100%');
    expect(larguraDaFaixa(-0.2)).toBe('0%');
  });
});

describe('textoSemClassificacao', () => {
  it('mostra o valor enquanto houver gasto sem classificação', () => {
    expect(textoSemClassificacao(800)).toBe(
      `${formatCurrency(800)} em categorias sem classificação: contas entram como essenciais e cartão como estilo de vida.`,
    );
    expect(textoSemClassificacao(0)).toBeNull();
    expect(textoSemClassificacao(-10)).toBeNull();
  });
});

describe('avisoSemRenda', () => {
  const pessoa = (nome: string, renda: number | null) => ({ id: 1, nome, renda, gastos: 10, sobra: null });

  it('diz de quem falta a renda', () => {
    expect(avisoSemRenda([pessoa('ANA', null), pessoa('BETO', 10)])).toBe(
      'Sem renda informada: ANA. A sobra da casa pode estar menor que a real.',
    );
    expect(avisoSemRenda([pessoa('ANA', null), pessoa('BETO', null), pessoa('CAIO', 5)])).toBe(
      'Sem renda informada: ANA e BETO. A sobra da casa pode estar menor que a real.',
    );
  });

  it('sem ninguém faltando, ou sem nenhuma renda na casa, não avisa', () => {
    expect(avisoSemRenda([pessoa('BETO', 10)])).toBeNull();
    expect(avisoSemRenda([])).toBeNull();
    expect(avisoSemRenda([pessoa('ANA', null)])).toBeNull();
  });
});
