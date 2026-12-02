import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

test('usuário comum não vê geração solar, FIPE nem câmbio', async ({ page, browser }) => {
  // o admin cadastra uma pessoa comum, com senha, pela tela de Pessoas
  await entrar(page);
  await page.goto('/pessoa');
  await page.getByRole('button', { name: 'Nova pessoa' }).click();
  const sufixo = unico();
  const email = `usuario-${sufixo}@e2e.local`;
  const senha = 'senha-e2e-123';
  const modal = page.getByRole('dialog', { name: 'Nova pessoa' });
  await modal.getByLabel('Nome').fill(`E2E USUARIO ${sufixo}`);
  await modal.getByLabel('E-mail (login)').fill(email);
  await modal.getByLabel('Senha', { exact: true }).fill(senha);
  await modal.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Pessoa cadastrada.')).toBeVisible();

  // a pessoa entra numa janela separada (outra sessão)
  const contexto = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const tela = await contexto.newPage();
  await entrar(tela, email, senha);
  await expect(tela).toHaveURL(/\/$/);
  await expect(tela.getByText(/^(Bom dia|Boa tarde|Boa noite)/).first()).toBeVisible();

  await expect(tela.getByRole('region', { name: 'Geração solar hoje' })).toHaveCount(0);
  await expect(tela.getByText('Economia solar no mês')).toHaveCount(0);
  await expect(tela.getByText('Valor do carro (FIPE)')).toHaveCount(0);
  await expect(tela.getByText('Câmbio hoje')).toHaveCount(0);

  await tela.goto('/energia');
  await expect(tela).toHaveURL(/\/$/);
  await expect(tela.getByRole('heading', { name: 'Energia Solar' })).toHaveCount(0);
  await contexto.close();
});
