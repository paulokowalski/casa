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

describe('tema: alvos de toque', () => {
  type Estilo = Record<string, unknown>;
  type Slots = Record<string, Estilo | ((props: { theme: typeof theme }) => Estilo)>;
  const estilo = (componente: string, slot: string): Estilo => {
    const componentes = theme.components as Record<string, { styleOverrides?: Slots } | undefined>;
    const regra = componentes[componente]?.styleOverrides?.[slot];
    return (typeof regra === 'function' ? regra({ theme }) : regra) ?? {};
  };

  it.each([
    ['MuiButton', 'root'],
    ['MuiButton', 'sizeSmall'],
    ['MuiTab', 'root'],
    ['MuiToggleButton', 'root'],
    ['MuiOutlinedInput', 'root'],
  ])('em tela de toque, %s (%s) tem pelo menos 44px de altura', (componente, slot) => {
    expect(estilo(componente, slot)['@media (pointer: coarse)']).toEqual({ minHeight: 44 });
  });

  it.each(['MuiIconButton', 'MuiCheckbox'])('em tela de toque, %s tem pelo menos 44px nos dois lados', (componente) => {
    expect(estilo(componente, 'root')['@media (pointer: coarse)']).toEqual({ minWidth: 44, minHeight: 44 });
  });

  it('em tela de toque, só o chip que se clica cresce', () => {
    const chip = estilo('MuiChip', 'root');
    expect(chip['@media (pointer: coarse)']).toBeUndefined();
    expect(chip.variants).toContainEqual({
      props: { clickable: true },
      style: { '@media (pointer: coarse)': { minHeight: 44 } },
    });
  });

  it('com mouse, o botão pequeno e a aba continuam com a altura de antes', () => {
    expect(estilo('MuiButton', 'sizeSmall').minHeight).toBe(32);
    expect(estilo('MuiTab', 'root').minHeight).toBe(34);
  });
});
