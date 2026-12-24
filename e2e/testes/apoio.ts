import { expect, type BrowserContext, type Page } from '@playwright/test';

/** Credenciais do admin do banco de teste (criadas pelo e2e/rodar.sh). */
export const ADMIN = {
  email: process.env.E2E_EMAIL ?? 'admin@e2e.local',
  senha: process.env.E2E_SENHA ?? '',
};

type EstadoDoNavegador = Awaited<ReturnType<BrowserContext['storageState']>>;

const SITE = process.env.E2E_URL ?? 'http://localhost:3000';
const PAGINA_SEM_TELA = '/robots.txt';
const sessoes = new Map<string, EstadoDoNavegador>();

export async function entrarPelaTela(page: Page, email = ADMIN.email, senha = ADMIN.senha) {
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

async function sessaoPelaApi(page: Page, email: string, senha: string): Promise<EstadoDoNavegador> {
  const resposta = await page.request.post('/casa-api/v1/auth/login', { data: { email, senha } });
  expect(resposta.status()).toBe(200);
  const { cookies } = await page.context().storageState();
  return {
    cookies,
    origins: [{ origin: SITE, localStorage: [{ name: 'casa.sessao', value: await resposta.text() }] }],
  };
}

export async function entrar(page: Page, email = ADMIN.email, senha = ADMIN.senha) {
  const sessao = sessoes.get(email) ?? (await sessaoPelaApi(page, email, senha));
  sessoes.set(email, sessao);
  await page.context().setStorageState(sessao);
  await page.goto(PAGINA_SEM_TELA);
}

export async function entrarNoInicio(page: Page, email = ADMIN.email, senha = ADMIN.senha) {
  await entrar(page, email, senha);
  await page.goto('/');
}

/** Sufixo único por execução, para os testes não colidirem entre si nem entre os projetos (celular/computador). */
export function unico(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

export async function sairEVoltar(page: Page, minutos: number) {
  await page.evaluate((min) => {
    let escondida = true;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => escondida });
    document.dispatchEvent(new Event('visibilitychange'));
    const agora = Date.now;
    Date.now = () => agora() + min * 60_000;
    escondida = false;
    document.dispatchEvent(new Event('visibilitychange'));
  }, minutos);
}
