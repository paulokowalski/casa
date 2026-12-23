import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linhasSemMarcaDoComputador } from './regras-e2e.mjs';

const TESTES = fileURLToPath(new URL('../e2e/testes', import.meta.url));

const semMarca = readdirSync(TESTES)
  .filter((arquivo) => arquivo.endsWith('.spec.ts'))
  .flatMap((arquivo) =>
    linhasSemMarcaDoComputador(readFileSync(join(TESTES, arquivo), 'utf8')).map((linha) => `${arquivo}:${linha}`),
  );

if (semMarca.length > 0) {
  console.error(
    `formatos-e2e: teste que muda no computador precisa de { tag: '@computador' }, senão o commit não o roda lá:\n  ${semMarca.join('\n  ')}`,
  );
  process.exit(1);
}
console.log('formatos-e2e: ok.');
