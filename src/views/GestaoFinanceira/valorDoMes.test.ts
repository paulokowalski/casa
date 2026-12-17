import { describe, expect, it } from 'vitest';
import { decidirValorDoMes } from './valorDoMes';

const proprio = (valor: number | null) => ({ valor, herdado: false, doCadastro: false });

describe('decidirValorDoMes', () => {
  it('valor novo é salvo', () => {
    expect(decidirValorDoMes('8.500,00', proprio(8000))).toEqual({ tipo: 'salvar', valor: 8500 });
    expect(decidirValorDoMes('8.500,00', proprio(null))).toEqual({ tipo: 'salvar', valor: 8500 });
  });

  it('o mesmo valor já gravado no mês não salva de novo', () => {
    expect(decidirValorDoMes('8.000,00', proprio(8000))).toEqual({ tipo: 'nada' });
  });

  it('campo vazio sem valor no mês não faz nada', () => {
    expect(decidirValorDoMes('', proprio(null))).toEqual({ tipo: 'nada' });
  });

  it('o mesmo valor herdado do mês anterior é gravado no mês', () => {
    expect(decidirValorDoMes('8.000,00', { valor: 8000, herdado: true, doCadastro: false })).toEqual({
      tipo: 'salvar',
      valor: 8000,
    });
  });

  it('apagar o valor próprio do mês remove (salva nulo)', () => {
    expect(decidirValorDoMes('', proprio(8000))).toEqual({ tipo: 'salvar', valor: null });
  });

  it('zero ou negativo conta como apagar', () => {
    expect(decidirValorDoMes('0,00', proprio(8000))).toEqual({ tipo: 'salvar', valor: null });
    expect(decidirValorDoMes('-100,00', proprio(8000))).toEqual({ tipo: 'salvar', valor: null });
  });

  const doCadastro = { valor: 8000, herdado: false, doCadastro: true };

  it('apagar quando o mês já usa o valor do cadastro não remove nada', () => {
    expect(decidirValorDoMes('', doCadastro)).toEqual({ tipo: 'manterCadastro' });
  });

  it('sair do campo sem mudar o valor do cadastro não grava nada', () => {
    expect(decidirValorDoMes('8.000,00', doCadastro)).toEqual({ tipo: 'nada' });
  });

  it('valor diferente do cadastro é salvo como do mês', () => {
    expect(decidirValorDoMes('9.000,00', doCadastro)).toEqual({ tipo: 'salvar', valor: 9000 });
  });
});
