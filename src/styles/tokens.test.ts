import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { chartPalette } from './tokens';

const CONTRASTE_MINIMO_DE_GRAFICO = 3;
const CARTAO_CLARO = '#ffffff';
const CARTAO_ESCURO = '#25262a';

describe('chartPalette', () => {
  it.each(chartPalette.slice(0, 5))('a cor principal %s se destaca no cartão claro e no escuro', (cor) => {
    expect(getContrastRatio(cor, CARTAO_CLARO)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_DE_GRAFICO);
    expect(getContrastRatio(cor, CARTAO_ESCURO)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_DE_GRAFICO);
  });

  it('não repete cor', () => {
    expect(new Set(chartPalette).size).toBe(chartPalette.length);
  });
});
