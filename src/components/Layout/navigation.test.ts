import { describe, expect, it } from 'vitest';
import { navegacao, telaDoAssunto } from './navigation';

const secao = (isAdmin: boolean, id: string) => navegacao(isAdmin).sections.find((s) => s.id === id)!;

describe('tela que o botão do assunto abre', () => {
  const familia = navegacao(true).sections.find((s) => s.items.some((i) => i.to === '/passagens'))!.id;

  it('volta à última tela aberta', () => {
    expect(telaDoAssunto(secao(true, familia), '/passagens')).toBe('/passagens');
  });

  it('tela que não é de quem está logado abre a primeira dele', () => {
    const doComum = secao(false, familia);
    expect(telaDoAssunto(doComum, '/passagens')).toBe(doComum.items[0].to);
    expect(telaDoAssunto(doComum, '/agenda')).toBe('/agenda');
  });

  it('sem última tela abre a primeira', () => {
    const doAdmin = secao(true, familia);
    expect(telaDoAssunto(doAdmin, undefined)).toBe(doAdmin.items[0].to);
  });
});
