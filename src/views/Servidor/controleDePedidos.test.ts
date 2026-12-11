import { describe, expect, it } from 'vitest';
import { controleDePedidos } from './controleDePedidos';

describe('controleDePedidos', () => {
  it('começa livre e fica ocupado enquanto há pedido em curso', () => {
    const c = controleDePedidos();
    expect(c.ocupado()).toBe(false);
    const p = c.iniciar();
    expect(c.ocupado()).toBe(true);
    expect(c.vale(p)).toBe(true);
    c.terminar(p);
    expect(c.ocupado()).toBe(false);
  });

  it('a resposta de um pedido velho não vale quando um mais novo começou', () => {
    const c = controleDePedidos();
    const velho = c.iniciar();
    const novo = c.iniciar();
    expect(c.vale(velho)).toBe(false);
    expect(c.vale(novo)).toBe(true);
  });

  it('o pedido velho terminando não libera a leitura enquanto o novo está em curso', () => {
    const c = controleDePedidos();
    const velho = c.iniciar();
    const novo = c.iniciar();
    c.terminar(velho);
    expect(c.ocupado()).toBe(true);
    c.terminar(novo);
    expect(c.ocupado()).toBe(false);
  });

  it('invalidar descarta os pedidos em curso e libera a próxima leitura', () => {
    const c = controleDePedidos();
    const p = c.iniciar();
    c.invalidar();
    expect(c.vale(p)).toBe(false);
    expect(c.ocupado()).toBe(false);
    c.terminar(p);
    expect(c.ocupado()).toBe(false);
  });

  it('um pedido novo depois de invalidar vale normalmente', () => {
    const c = controleDePedidos();
    c.iniciar();
    c.invalidar();
    const p = c.iniciar();
    expect(c.vale(p)).toBe(true);
    expect(c.ocupado()).toBe(true);
  });
});
