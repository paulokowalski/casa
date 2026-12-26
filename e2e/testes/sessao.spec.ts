import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarPelaTela, unico } from './apoio';
import { SENHA, criarPessoa } from './contasDeTeste';

const daConta = (page: Page, nome: string) => page.getByRole('button', { name: `Conta de ${nome}` });
const telaDeEntrar = (page: Page) => page.getByRole('button', { name: 'Entrar', exact: true });

async function loginGuardado(page: Page) {
  return page.evaluate(() => JSON.parse(window.localStorage.getItem('casa.sessao') ?? 'null'));
}

async function guardar(page: Page, sessao: object) {
  await page.evaluate((s) => window.localStorage.setItem('casa.sessao', JSON.stringify(s)), sessao);
}

async function deixarAApiFora(page: Page) {
  await page.route(/\/v1\//, (route) => route.fulfill({ status: 503, json: { mensagem: 'fora' } }));
}

async function sair(page: Page) {
  await page.getByRole('button', { name: /^Conta de / }).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
}

test('a aba acompanha quem sai e quem entra em outra aba', { tag: '@computador' }, async ({ page, context }) => {
  await entrar(page);
  const { nome: admin } = (await loginGuardado(page)).usuario;
  const pessoa = await criarPessoa(page);
  await page.goto('/pessoa');
  await expect(daConta(page, admin)).toBeVisible();

  const outra = await context.newPage();
  await outra.goto('/mais');
  await sair(outra);
  await expect(telaDeEntrar(page)).toBeVisible();
  expect(await page.getByText('Sua sessão expirou').count()).toBe(0);

  await entrarPelaTela(outra, pessoa.email, SENHA);
  await expect(daConta(page, pessoa.nome)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

for (const [resposta, status] of [
  ['recusa', 401],
  ['resposta', 200],
] as const) {
  test(`${resposta} atrasada de um login antigo não mexe no login mais novo`, async ({ page, context }) => {
    await entrar(page);
    const novo = await loginGuardado(page);
    const outra = await context.newPage();
    await outra.goto('/robots.txt');

    let soltar = () => {};
    const liberada = new Promise<void>((resolver) => (soltar = resolver));
    let presos = 0;
    await deixarAApiFora(page);
    await page.route(/\/v1\/auth\/me/, async (route) => {
      presos++;
      await liberada;
      await route.fulfill({ status, json: { ...novo.usuario, nome: 'PESSOA ANTIGA', mensagem: 'Acesso encerrado' } });
    });
    await guardar(page, { ...novo, token: 'velho' });
    await page.goto('/mais');
    await expect.poll(() => presos).toBe(1);

    await guardar(outra, novo);
    const atrasada = page.waitForResponse(/\/v1\/auth\/me/);
    soltar();
    await (await atrasada).finished();
    await daConta(page, novo.usuario.nome).click();
    await expect(page.getByRole('menuitem', { name: 'Sair' })).toBeVisible();
    expect(await loginGuardado(page)).toMatchObject({ token: novo.token, usuario: { nome: novo.usuario.nome } });
  });
}

test('ao voltar para a aba, ela pega o login que mudou enquanto estava parada', async ({ page }) => {
  await entrar(page);
  const sessao = await loginGuardado(page);
  await deixarAApiFora(page);
  await page.goto('/mais');
  await expect(daConta(page, sessao.usuario.nome)).toBeVisible();
  await guardar(page, { ...sessao, token: 'de-outra-aba', usuario: { ...sessao.usuario, nome: 'OUTRA PESSOA E2E' } });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(daConta(page, 'OUTRA PESSOA E2E')).toBeVisible();
});

test('prazo da aba que vence com um login mais novo guardado não tira ninguém do sistema', async ({ page }) => {
  await entrar(page);
  const sessao = await loginGuardado(page);
  await deixarAApiFora(page);
  const prazo = Date.now() + 6_000;
  await guardar(page, { ...sessao, token: 'desta-aba', expiraEm: new Date(prazo).toISOString() });
  await page.goto('/mais');
  await expect(daConta(page, sessao.usuario.nome)).toBeVisible();
  await guardar(page, { ...sessao, usuario: { ...sessao.usuario, nome: 'LOGIN MAIS NOVO E2E' } });
  await expect(daConta(page, 'LOGIN MAIS NOVO E2E')).toBeVisible();
  expect(Date.now()).toBeGreaterThanOrEqual(prazo);
  expect((await loginGuardado(page)).token).toBe(sessao.token);
});

test('login recusado de verdade volta para a tela de entrar com o aviso', async ({ page }) => {
  await entrar(page);
  await guardar(page, { ...(await loginGuardado(page)), token: 'invalido' });
  await page.goto('/mais');
  await expect(telaDeEntrar(page)).toBeVisible();
  await expect(page.getByText('Sua sessão expirou. Entre de novo.')).toBeVisible();
});

test('prazo que vence com a tela aberta volta para a tela de entrar com o aviso', async ({ page }) => {
  await entrar(page);
  const sessao = await loginGuardado(page);
  await guardar(page, { ...sessao, expiraEm: new Date(Date.now() + 5_000).toISOString() });
  await page.goto('/mais');
  await expect(daConta(page, sessao.usuario.nome)).toBeVisible();
  await expect(page.getByText('Sua sessão expirou. Entre de novo.')).toBeVisible();
});

test('celular: depois de trocar de pessoa, o assunto abre uma tela dela', async ({ page }, info) => {
  test.skip(info.project.name !== 'celular', 'só no celular');
  await entrar(page);
  const pessoa = await criarPessoa(page);
  await page.goto('/passagens');
  await sair(page);
  await page.getByLabel('E-mail', { exact: true }).fill(pessoa.email);
  await page.getByLabel('Senha', { exact: true }).fill(SENHA);
  await telaDeEntrar(page).click();
  await expect(daConta(page, pessoa.nome)).toBeVisible();
  await page.getByRole('navigation', { name: 'Navegação' }).getByRole('link', { name: 'Família' }).click();
  await expect(page).toHaveURL(/\/agenda/);
});

test('trocar a própria senha mantém este aparelho e derruba o outro', async ({ page, browser }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const nova = `nova-${unico()}-senha`;
  await page.evaluate(() => window.localStorage.clear());
  await entrarPelaTela(page, pessoa.email, SENHA);
  const contexto = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const outroAparelho = await contexto.newPage();
  await entrarPelaTela(outroAparelho, pessoa.email, SENHA);

  await page.getByRole('button', { name: /^Conta de / }).click();
  await page.getByRole('menuitem', { name: 'Trocar minha senha' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Trocar minha senha' });
  const trocar = dialogo.getByRole('button', { name: 'Trocar senha' });
  const campoNova = dialogo.getByLabel('Nova senha', { exact: true });
  const repetida = dialogo.getByLabel('Repita a nova senha');
  await expect(trocar).toBeDisabled();
  await dialogo.getByLabel('Senha atual').fill('errada-errada');
  await campoNova.fill(nova);
  await repetida.fill(`${nova}x`);
  await expect(dialogo.getByText('Diferente da nova senha')).toBeVisible();
  await expect(trocar).toBeDisabled();
  await repetida.fill(nova);
  await trocar.click();
  await expect(dialogo.getByRole('alert')).toContainText('A senha atual não confere');
  await expect(campoNova).toHaveValue(nova);
  await expect(campoNova).toHaveAttribute('type', 'password');
  await dialogo.getByLabel('Mostrar as senhas').check();
  await expect(campoNova).toHaveAttribute('type', 'text');

  await dialogo.getByLabel('Senha atual').fill(SENHA);
  const fotos = page.waitForResponse((r) => r.url().endsWith('/fotos/sessao') && r.request().method() === 'POST');
  await trocar.click();
  await expect(page.getByText('Senha trocada. Os outros aparelhos vão precisar entrar de novo.')).toBeVisible();
  await expect(dialogo).toBeHidden();
  expect((await fotos).ok()).toBe(true);
  await page.goto('/mais');
  await expect(daConta(page, pessoa.nome)).toBeVisible();

  await outroAparelho.goto('/agenda');
  await expect(telaDeEntrar(outroAparelho)).toBeVisible();
  await entrarPelaTela(outroAparelho, pessoa.email, nova);
  await contexto.close();
});

test('em Pessoas, a própria senha não é campo e a de outra pessoa é', async ({ page }) => {
  await entrar(page);
  const { usuario } = await loginGuardado(page);
  await page.goto('/pessoa');
  const editar = async (nome: string) => {
    await page
      .getByRole('row')
      .or(page.getByRole('listitem'))
      .filter({ hasText: nome })
      .getByRole('button', { name: /^Editar/ })
      .click();
    return page.getByRole('dialog', { name: 'Editar pessoa' });
  };
  const minha = await editar(usuario.nome);
  await expect(minha).toContainText('Trocar minha senha');
  await expect(minha.locator('input[type="password"]')).toHaveCount(0);
  await minha.getByRole('button', { name: 'Cancelar' }).click();
  await expect(minha).toBeHidden();
  const dela = await editar('E2E COMPRADOR');
  await expect(dela.getByLabel('Senha', { exact: true })).toBeVisible();
  await expect(dela).not.toContainText('Trocar minha senha');
});
