import { describe, expect, it } from 'vitest';
import { theme } from './theme';
import { tones } from './tokens';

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

describe('tema: avisos', () => {
  const variantes = theme.components?.MuiAlert?.styleOverrides?.root as { variants?: unknown[] } | undefined;

  it.each([
    ['success', tones.success],
    ['info', tones.info],
    ['warning', tones.warning],
    ['error', tones.error],
  ])('o aviso %s usa o fundo e o texto da casa, não o quase preto padrão do MUI', (severity, tom) => {
    expect(variantes?.variants).toContainEqual({
      props: { severity, variant: 'standard' },
      style: { backgroundColor: tom.bg, color: tom.fg, '& .MuiAlert-icon': { color: tom.solid } },
    });
  });

  it('a mensagem rápida (filled) fica fora da regra e mantém o fundo forte', () => {
    const lista = (variantes?.variants ?? []) as { props: { variant?: string } }[];
    expect(lista.map((v) => v.props.variant)).toEqual(['standard', 'standard', 'standard', 'standard']);
  });
});
