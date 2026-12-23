import { describe, expect, it } from 'vitest';
import { errosDoMapa, linhasSemMarcaDoComputador } from './regras-e2e.mjs';

describe('errosDoMapa', () => {
  it('aceita o mapa certo, com comentários, linhas vazias e destinos especiais', () => {
    const mapa = '# comentário\n\n*.md NENHUM\ne2e/*.ts PROPRIO\nsrc/App.tsx TODOS\nsrc/views/Agenda/*   agenda sino\n';
    expect(errosDoMapa(mapa, ['agenda', 'sino'])).toEqual([]);
  });

  it('acusa linha sem testes', () => {
    expect(errosDoMapa('src/a/* agenda\nsrc/b/*', ['agenda'])).toEqual(['src/b/* está sem testes']);
  });

  it('acusa teste citado que não existe, uma vez só', () => {
    expect(errosDoMapa('src/a/* agenda velho\nsrc/b/* velho', ['agenda'])).toEqual([
      'velho está no mapa, mas o teste não existe',
    ]);
  });

  it('acusa teste que não está em nenhuma linha, mesmo citado num comentário', () => {
    expect(errosDoMapa('# novo\nsrc/a/* agenda', ['agenda', 'novo'])).toEqual([
      'novo não está em nenhuma linha do mapa',
    ]);
  });
});

const teste = (corpo, { marca = '', parametros = '{ page, isMobile }' } = {}) =>
  `test('título'${marca}, async (${parametros}) => {\n${corpo}\n});\n`;
const MARCA = ", { tag: '@computador' }";

describe('linhasSemMarcaDoComputador', () => {
  it('arquivo sem testes não tem o que acusar', () => {
    expect(linhasSemMarcaDoComputador('export const isMobile = true;\n')).toEqual([]);
  });

  it('teste igual nos dois formatos não precisa da marca', () => {
    expect(linhasSemMarcaDoComputador(teste('  await entrar(page);', { parametros: '{ page }' }))).toEqual([]);
  });

  it('acusa quem usa isMobile ou compara o nome do projeto', () => {
    const texto =
      teste('  if (isMobile) return;') +
      teste("  if (info.project.name === 'celular') return;", { parametros: '{ page }, info' }) +
      teste("  test.skip(info.project.name !== 'computador', 'motivo');", { parametros: '{ page }, info' });
    expect(linhasSemMarcaDoComputador(texto)).toEqual([1, 4, 7]);
  });

  it('aceita quem depende do formato e tem a marca', () => {
    expect(linhasSemMarcaDoComputador(teste('  if (isMobile) return;', { marca: MARCA }))).toEqual([]);
  });

  it('enxerga o título na linha de baixo', () => {
    const texto = "test(\n  'título',\n  async ({ isMobile }) => {\n    if (isMobile) return;\n  },\n);\n";
    expect(linhasSemMarcaDoComputador(texto)).toEqual([1]);
  });

  it('a marca do teste seguinte não vale para o anterior', () => {
    const marcadoEmVariasLinhas = "test(\n  'outro',\n  { tag: '@computador' },\n  async ({ isMobile }) => {},\n);\n";
    expect(linhasSemMarcaDoComputador(teste('  if (isMobile) return;') + marcadoEmVariasLinhas)).toEqual([1]);
  });

  it('teste só do celular não precisa da marca', () => {
    const texto =
      teste("  test.skip(!isMobile, 'só no celular');") +
      teste("  test.skip(info.project.name !== 'celular', 'só no celular');", { parametros: '{ page }, info' });
    expect(linhasSemMarcaDoComputador(texto)).toEqual([]);
  });

  it('arquivo só do computador precisa da marca em todos os testes', () => {
    const texto =
      "test.skip(({ isMobile }) => isMobile, 'motivo');\n" +
      teste('', { parametros: '{ page }' }) +
      teste('', { parametros: '{ page }', marca: MARCA });
    expect(linhasSemMarcaDoComputador(texto)).toEqual([2]);
  });

  it('nome do projeto usado só na captura não conta', () => {
    const texto = teste('  await page.screenshot({ path: `${info.project.name}.png` });', {
      parametros: '{ page }, info',
    });
    expect(linhasSemMarcaDoComputador(texto)).toEqual([]);
  });

  it('enxerga teste dentro de laço', () => {
    const texto =
      'for (const rota of ROTAS)\n  test(`${rota} abre`, async ({ isMobile }) => {\n    if (isMobile) return;\n  });\n';
    expect(linhasSemMarcaDoComputador(texto)).toEqual([2]);
  });
});
