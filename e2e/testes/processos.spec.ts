import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

const processo = (pid: number, nome: string, container: string | null, cpuPct: number) => ({
  pid,
  ppid: 1,
  usuario: 'root',
  nome,
  comando: `${nome} --exemplo -XX:+UseG1GC -XX:MaxGCPauseMillis=100 -jar app.jar`, // longo como os de verdade
  container,
  estado: 'S',
  cpuPct,
  memoriaPct: 1,
  memoriaBytes: 1_048_576,
  virtualBytes: 2_097_152,
  prioridade: 20,
  nice: 0,
  threads: 1,
  tempoCpuSegundos: 10,
  kernel: false,
});

const PROCESSOS = {
  lidoEm: new Date().toISOString(),
  cpuPct: 10,
  nucleosPct: [10, 10],
  memoriaTotal: 8_589_934_592,
  memoriaUsada: 4_294_967_296,
  memoriaCache: 1_073_741_824,
  swapTotal: 0,
  swapUsada: 0,
  carga: [0.5, 0.4, 0.3],
  uptimeSegundos: 3600,
  tarefas: 3,
  threads: 3,
  rodando: 1,
  processos: [processo(10, 'java', 'casa-api', 5), processo(20, 'sshd', null, 9), processo(30, 'nginx', 'casa', 3)],
};

test(
  'aba Processos mostra o container em coluna própria e ordena por ela',
  { tag: '@computador' },
  async ({ page, isMobile }) => {
    await page.route(/\/v1\/servidor\/processos/, (route) => route.fulfill({ json: PROCESSOS }));
    await entrar(page);
    await page.goto('/servidor?aba=processos');

    const tabela = page.getByRole('table', { name: 'Processos do servidor' });
    const linha = (nome: string) => tabela.getByRole('row').filter({ hasText: `${nome} --exemplo` });
    await expect(linha('java')).toBeVisible();
    const coluna = await tabela.getByRole('columnheader').allInnerTexts();
    const indice = coluna.findIndex((c) => c.trim() === 'Container');
    expect(indice).toBeGreaterThan(-1);
    await expect(linha('java').getByRole('cell').nth(indice)).toHaveText('casa-api');
    await expect(linha('sshd').getByRole('cell').nth(indice)).toHaveText('');
    // PID e Usuário só no computador; Container nos dois
    await expect(tabela.getByRole('columnheader', { name: 'PID' })).toBeVisible({ visible: !isMobile });
    await expect(tabela.getByRole('columnheader', { name: 'Container' })).toBeVisible();

    const ordem = async () =>
      (await tabela.getByRole('row').allInnerTexts()).slice(1).map((t) => t.match(/(\w+) --exemplo/)?.[1]);
    await expect.poll(ordem).toEqual(['sshd', 'java', 'nginx']); // padrão: mais CPU primeiro

    await tabela.getByRole('button', { name: 'Container' }).click();
    // crescente, como as outras colunas de texto: o sem container numa ponta (não no meio como o texto "null")
    await expect.poll(ordem).toEqual(['sshd', 'nginx', 'java']);
    await tabela.getByRole('button', { name: 'Container' }).click();
    await expect.poll(ordem).toEqual(['java', 'nginx', 'sshd']);

    // comando longo: a tabela rola para o lado dentro da própria caixa, com a barra no pé da caixa à vista
    const caixa = tabela.locator('xpath=..');
    await caixa.scrollIntoViewIfNeeded();
    const medidas = await caixa.evaluate((el) => ({
      sobra: el.scrollWidth - el.clientWidth,
      pe: el.getBoundingClientRect().bottom,
      tela: window.innerHeight,
    }));
    expect(medidas.sobra).toBeGreaterThan(0);
    expect(Math.floor(medidas.pe)).toBeLessThanOrEqual(medidas.tela);

    await page.getByLabel('Filtrar processos').fill('casa-api');
    await expect.poll(ordem).toEqual(['java']);
  },
);
