import { describe, expect, it } from 'vitest';
import manifestoBruto from '../public/manifest.webmanifest?raw';
import html from '../index.html?raw';

const manifesto = JSON.parse(manifestoBruto) as Record<string, string>;
const metasDaCor = [...html.matchAll(/<meta name="theme-color"([^>]*)\/>/g)].map((m) => m[1]);

// Fundo dos dois modos do tema (tokens.ts: surface.background)
const FUNDO_CLARO = '#f2f2f7';
const FUNDO_ESCURO = '#000000';

describe('PWA: cores ao abrir o app instalado', () => {
  it('o manifesto usa o fundo do modo claro (o padrão "Sistema" na maioria dos aparelhos durante o dia)', () => {
    expect(manifesto.background_color).toBe(FUNDO_CLARO);
    expect(manifesto.theme_color).toBe(FUNDO_CLARO);
  });

  it('a barra do navegador segue o aparelho antes de o app carregar: uma cor para o claro e outra para o escuro', () => {
    expect(metasDaCor).toHaveLength(2);
    expect(metasDaCor.find((m) => m.includes('prefers-color-scheme: light'))).toContain(`content="${FUNDO_CLARO}"`);
    expect(metasDaCor.find((m) => m.includes('prefers-color-scheme: dark'))).toContain(`content="${FUNDO_ESCURO}"`);
  });

  it('a página aceita os dois esquemas de cor', () => {
    expect(html).toContain('<meta name="color-scheme" content="light dark" />');
  });
});

describe('PWA: ícone do app com o Tijolo', () => {
  // Os PNGs foram trocados pelo mascote (scripts/icones/gerar.mjs): a versão no endereço faz o aparelho baixar de novo
  const icones = (JSON.parse(manifestoBruto) as { icons: { src: string }[] }).icons.map((i) => i.src);

  it('os ícones do manifesto apontam para a versão nova', () => {
    expect(icones).toEqual(['/icon-192.png?v=3', '/icon-512.png?v=3', '/icon-maskable-512.png?v=3']);
  });

  it('o ícone do iPhone aponta para a versão nova', () => {
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />');
  });
});
