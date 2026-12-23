import { describe, expect, it } from 'vitest';
import { pessoasDaVisao } from './pessoasDaVisao';

const ana = { id: 1 };
const beto = { id: 2 };
const admin = { usuarioId: 1, isAdmin: true };
const comum = { usuarioId: 2, isAdmin: false };

describe('pessoasDaVisao', () => {
  it('administrador pede a casa e recebe todas as pessoas', () => {
    expect(pessoasDaVisao([ana, beto], { ...admin, pedido: 'casa' })).toEqual({
      casa: true,
      pessoas: [ana, beto],
      naUrl: 'casa',
    });
  });

  it('usuário comum que pede a casa ou outra pessoa vê só o próprio mês, sem pessoa no endereço', () => {
    const soBeto = { casa: false, pessoas: [beto], naUrl: null };
    expect(pessoasDaVisao([ana, beto], { ...comum, pedido: 'casa' })).toEqual(soBeto);
    expect(pessoasDaVisao([ana, beto], { ...comum, pedido: '1' })).toEqual(soBeto);
  });

  it('com uma pessoa só não existe visão da casa', () => {
    expect(pessoasDaVisao([ana], { ...admin, pedido: 'casa' })).toEqual({ casa: false, pessoas: [ana], naUrl: 1 });
  });

  it('enquanto as pessoas não chegam, guarda o pedido no endereço', () => {
    expect(pessoasDaVisao([], { ...admin, pedido: 'casa' })).toEqual({ casa: false, pessoas: [], naUrl: 'casa' });
    expect(pessoasDaVisao([], { ...admin, pedido: '2' })).toEqual({ casa: false, pessoas: [], naUrl: 2 });
  });

  it('sem pedido abre na pessoa do usuário; pedido desconhecido abre na primeira', () => {
    expect(pessoasDaVisao([beto, ana], { ...admin, pedido: null })).toMatchObject({ pessoas: [ana], naUrl: 1 });
    expect(pessoasDaVisao([ana, beto], { ...admin, pedido: '2' })).toMatchObject({ pessoas: [beto], naUrl: 2 });
    expect(pessoasDaVisao([ana, beto], { ...admin, pedido: '99' })).toMatchObject({ pessoas: [ana], naUrl: 1 });
  });
});
