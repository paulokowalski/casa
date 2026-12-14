import { describe, expect, it } from 'vitest';
import { theme } from './theme';

// No iPhone, focar um campo com fonte menor que 16px dá zoom na página; no PWA instalado o zoom fica preso
// depois do login e a tela aparece cortada à direita.
describe('tema: campos de texto no celular', () => {
  const raiz = theme.components?.MuiInputBase?.styleOverrides?.root as Record<string, Record<string, unknown>>;

  it('em tela de toque, os campos usam 16px (o iPhone não dá zoom ao focar)', () => {
    expect(raiz['@media (pointer: coarse)']).toEqual({ fontSize: 16 });
  });

  it('no computador (mouse), a fonte do campo continua a do tema', () => {
    expect(Object.keys(raiz)).toEqual(['@media (pointer: coarse)']);
  });
});
