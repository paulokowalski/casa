import { describe, expect, it } from 'vitest';
import { opcoesDeMes } from './opcoesDeMes';

const mes = (codigo: string, descricao: string) => ({ codigo, descricao });
const rotulos = (...meses: ReturnType<typeof mes>[]) => opcoesDeMes(meses).map((o) => o.label);

describe('opcoesDeMes', () => {
  it('troca a descrição da API pelo nome do mês com acento e inicial maiúscula', () => {
    expect(opcoesDeMes([mes('3', 'MARCO')])).toEqual([{ value: '3', label: 'Março' }]);
  });

  it('aceita o código com e sem zero à esquerda, mantendo o código recebido', () => {
    expect(opcoesDeMes([mes('1', 'JANEIRO'), mes('01', 'JANEIRO')])).toEqual([
      { value: '1', label: 'Janeiro' },
      { value: '01', label: 'Janeiro' },
    ]);
  });

  it('vai até dezembro', () => {
    expect(rotulos(mes('12', 'DEZEMBRO'))).toEqual(['Dezembro']);
  });

  it('código fora de 1 a 12 ou que não é número fica com a descrição da API como veio', () => {
    expect(rotulos(mes('0', 'ZERO'), mes('13', 'TREZE'), mes('TODOS', 'TODOS'), mes('', 'VAZIO'))).toEqual([
      'ZERO',
      'TREZE',
      'TODOS',
      'VAZIO',
    ]);
  });

  it('lista vazia não tem opções', () => {
    expect(opcoesDeMes([])).toEqual([]);
  });
});
