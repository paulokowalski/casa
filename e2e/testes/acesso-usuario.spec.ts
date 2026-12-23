import { expect, test } from '@playwright/test';
import { entrar, entrarNoInicio, unico } from './apoio';

test('usuário comum não vê geração solar, FIPE nem câmbio', { tag: '@computador' }, async ({ page, browser }) => {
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
  await entrarNoInicio(tela, email, senha);
  await expect(tela).toHaveURL(/\/$/);
  await expect(tela.getByText(/^(Bom dia|Boa tarde|Boa noite)/).first()).toBeVisible();

  await expect(tela.getByRole('region', { name: 'Geração solar hoje' })).toHaveCount(0);
  await expect(tela.getByText('Economia solar no mês')).toHaveCount(0);
  await expect(tela.getByText('Valor do carro (FIPE)')).toHaveCount(0);
  await expect(tela.getByText('Câmbio hoje')).toHaveCount(0);

  await tela.goto('/energia');
  await expect(tela).toHaveURL(/\/$/);
  await expect(tela.getByRole('heading', { name: 'Energia Solar' })).toHaveCount(0);

  // o ar-condicionado é só do admin: nem a rota nem o item do menu
  await tela.goto('/ar-condicionado');
  await expect(tela).toHaveURL(/\/$/);
  await expect(tela.getByRole('heading', { name: 'Ar-condicionado' })).toHaveCount(0);
  if (test.info().project.name === 'celular') {
    // no celular os itens aparecem ao tocar no assunto; o comum nem tem o assunto Casa (só telas de admin)
    await page.getByRole('navigation', { name: 'Navegação' }).getByRole('link', { name: 'Casa' }).click();
    await expect(
      page.getByRole('navigation', { name: 'Telas de Casa' }).getByRole('link', { name: 'Ar', exact: true }),
    ).toBeVisible();
    await expect(tela.getByRole('navigation', { name: 'Navegação' }).getByRole('link', { name: 'Casa' })).toHaveCount(
      0,
    );
  } else {
    await expect(page.getByRole('link', { name: 'Ar-condicionado' })).toBeVisible();
    await expect(tela.getByRole('link', { name: 'Ar-condicionado' })).toHaveCount(0);
  }
  await contexto.close();
});
