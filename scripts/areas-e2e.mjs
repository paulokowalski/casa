import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { errosDoMapa } from './regras-e2e.mjs';

const E2E = fileURLToPath(new URL('../e2e', import.meta.url));

const existentes = readdirSync(join(E2E, 'testes'))
  .filter((arquivo) => arquivo.endsWith('.spec.ts'))
  .map((arquivo) => arquivo.replace('.spec.ts', ''));
const erros = errosDoMapa(readFileSync(join(E2E, 'areas.txt'), 'utf8'), existentes);

if (erros.length > 0) {
  console.error(`areas-e2e: corrija e2e/areas.txt:\n  ${erros.join('\n  ')}`);
  process.exit(1);
}
console.log(`areas-e2e: ok (${existentes.length} testes no mapa).`);
