// Gera os ícones do app (PWA e iPhone) com o Tijolo, o mascote (mesmo desenho de public/favicon.svg).
// Roda no Docker do Playwright (veja o README, "Ícones do app"): node scripts/icones/gerar.mjs
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const FUNDO = '#d3e3fd';
const mascote = readFileSync(new URL('../../public/favicon.svg', import.meta.url), 'utf8')
  .replace(/<svg[^>]*>/, '')
  .replace('</svg>', '');

// escala: quanto do lado o mascote ocupa; raio: canto do fundo (0 = quadrado, o sistema recorta)
const ICONES = [
  { arquivo: 'icon-192.png', lado: 192, escala: 0.78, raio: 0.22 },
  { arquivo: 'icon-512.png', lado: 512, escala: 0.78, raio: 0.22 },
  { arquivo: 'icon-maskable-512.png', lado: 512, escala: 0.6, raio: 0 },
  { arquivo: 'apple-touch-icon.png', lado: 180, escala: 0.74, raio: 0 },
];

const svg = ({ escala, raio }) => {
  const m = 104 / escala;
  const x = 60 - m / 2;
  const y = 62 - m / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${m} ${m}" width="100%" height="100%">
  <rect x="${x}" y="${y}" width="${m}" height="${m}" rx="${m * raio}" fill="${FUNDO}"/>${mascote}</svg>`;
};

const navegador = await chromium.launch();
for (const i of ICONES) {
  const pagina = await navegador.newPage({ viewport: { width: i.lado, height: i.lado } });
  await pagina.setContent(`<body style="margin:0">${svg(i)}</body>`);
  await pagina.screenshot({
    path: new URL(`../../public/${i.arquivo}`, import.meta.url).pathname,
    omitBackground: true,
  });
  await pagina.close();
}
await navegador.close();
