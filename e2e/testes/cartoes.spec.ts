import { expect, test, type Page } from '@playwright/test';
import { MONTHS_PT } from '../../src/utils/format';
import { entrar, unico } from './apoio';
import { criarCartao, criarCompra, criarPessoa, mesDistante } from './contasDeTeste';

test('mostra as faturas do cartão por mês de vencimento, com filtros nas compras', async ({ page }, info) => {
  await entrar(page);
  await page.goto('/cartoes');
  await expect(page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' })).toBeVisible();
  await page.screenshot({ path: info.outputPath(`cartoes-${info.project.name}.png`), fullPage: true });

  // dados.sql do casa-api: no E2E CARTAO, TV E2E (R$ 300 em 3x, comprada em 15/01/2031) e MERCADO E2E (R$ 50 à vista)
  await page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' }).click();
  const janela = page.getByRole('dialog', { name: /Faturas · E2E CARTAO/ });

  const resumo = janela.getByRole('region', { name: 'Fatura selecionada' });
  await expect(resumo.getByText('Fatura de fevereiro de 2031')).toBeVisible();
  await expect(resumo.getByLabel('Valor da fatura')).toHaveText(/R\$\s150,00/);

  await expect(resumo.getByText('A vencer')).toBeVisible();

  const fevereiro = janela.getByRole('region', { name: 'Compras da fatura de fevereiro de 2031' });
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();
  await expect(fevereiro.getByText('MERCADO E2E')).toBeVisible();
  await expect(fevereiro.getByText('1/3', { exact: true })).toBeVisible();
  await page.screenshot({ path: info.outputPath(`faturas-${info.project.name}.png`), fullPage: true });

  await fevereiro.getByRole('button', { name: 'Parceladas' }).click();
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();
  await expect(fevereiro.getByText('MERCADO E2E')).toHaveCount(0);

  await fevereiro.getByRole('button', { name: 'Todas' }).click();
  await fevereiro.getByLabel('Buscar compra').fill('mercado');
  await expect(fevereiro.getByText('MERCADO E2E')).toBeVisible();
  await expect(fevereiro.getByText('TV E2E')).toHaveCount(0);

  await fevereiro.getByLabel('Buscar compra').fill('nada assim');
  await expect(fevereiro.getByText('Nenhuma compra com esses filtros.')).toBeVisible();
  await fevereiro.getByRole('button', { name: 'Limpar filtros' }).click();
  await expect(fevereiro.getByText('TV E2E')).toBeVisible();

  await janela.getByRole('button', { name: /^abril de 2031: R\$\s100,00/ }).click();
  await expect(resumo.getByText('Fatura de abril de 2031')).toBeVisible();
  await expect(resumo.getByLabel('Valor da fatura')).toHaveText(/R\$\s100,00/);
  const abril = janela.getByRole('region', { name: 'Compras da fatura de abril de 2031' });
  await expect(abril.getByText('3/3', { exact: true })).toBeVisible();
  await expect(abril.getByText('MERCADO E2E')).toHaveCount(0);
});

test('marca e desmarca a fatura de março como paga', { tag: '@computador' }, async ({ page }, info) => {
  test.skip(info.project.name !== 'computador', 'os dois projetos pagariam a mesma fatura do banco de teste');
  await entrar(page);
  await page.goto('/cartoes');
  await page.getByRole('button', { name: 'Ver faturas de E2E CARTAO' }).click();
  const janela = page.getByRole('dialog', { name: /Faturas · E2E CARTAO/ });
  const resumo = janela.getByRole('region', { name: 'Fatura selecionada' });

  await janela.getByRole('button', { name: /^março de 2031: R\$\s100,00/ }).click();
  await expect(resumo.getByText('Fatura de março de 2031')).toBeVisible();
  await resumo.getByRole('button', { name: 'Marcar como paga' }).click();
  await expect(resumo.getByText(/^Paga em \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await resumo.getByRole('button', { name: 'Desmarcar pagamento' }).click();
  await expect(resumo.getByText('A vencer')).toBeVisible();
});

test('o cartão guarda o dia de fechamento e avisa quando falta o vencimento', async ({ page }, info) => {
  const nome = `FECHAMENTO ${unico()}`.toUpperCase();
  await entrar(page);
  await page.goto('/cartoes');
  await page.getByRole('button', { name: 'Novo cartão' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo cartão' });
  await novo.getByLabel('Nome do cartão').fill(nome);
  await novo.getByLabel('Dia de fechamento da fatura').fill('25');
  await expect(novo.getByText('Preencha também o vencimento para o cálculo valer')).toBeVisible();
  await novo.getByLabel('Dia de vencimento da fatura').fill('5');
  await expect(novo.getByText(/^Compra a partir desse dia vai para a fatura seguinte/)).toBeVisible();
  await page.screenshot({ path: info.outputPath(`fechamento-${info.project.name}.png`) });
  await novo.getByRole('button', { name: 'Cadastrar' }).click();
  await expect(page.getByText('Cartão cadastrado.')).toBeVisible();

  const cartao = page.getByRole('listitem').filter({ hasText: nome });
  await expect(cartao.getByText('Fecha dia 25 · Vence dia 5')).toBeVisible();
  await cartao.screenshot({ path: info.outputPath(`cartao-${info.project.name}.png`) });

  await page.getByRole('button', { name: `Editar ${nome}` }).click();
  await expect(page.getByLabel('Dia de fechamento da fatura')).toHaveValue('25');
});

const noCartao = (page: Page, nome: string) => page.getByRole('listitem').filter({ hasText: nome });
const mesDaFatura = (meses: number) => {
  const { ano, mes } = mesDistante(meses);
  const numero = String(mes).padStart(2, '0');
  return { ano, nome: MONTHS_PT[mes - 1].toLowerCase(), numero, codigo: `${ano}-${numero}` };
};

test('o cartão mostra a fatura atrasada, abre nela e passa para a seguinte quando ela é paga', async ({
  page,
}, info) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page, 10);
  const atrasada = mesDaFatura(-1);
  const seguinte = mesDaFatura(0);
  await criarCompra(page, pessoa, cartao, { produto: 'SOFA TESTE', fatura: atrasada.codigo, parcelas: 2 });
  await page.goto('/cartoes');

  const visual = noCartao(page, cartao.nome);
  await expect(visual.getByText(`Fatura de ${atrasada.nome}`, { exact: true })).toBeVisible();
  await expect(visual.getByText(/^R\$\s150,00$/)).toBeVisible();
  await expect(visual.getByText(`Atrasada: 10/${atrasada.numero}`)).toBeVisible();
  await page.screenshot({ path: info.outputPath(`em-aberto-${info.project.name}.png`), fullPage: true });

  await page.getByRole('button', { name: `Ver faturas de ${cartao.nome}` }).click();
  const janela = page.getByRole('dialog', { name: `Faturas · ${cartao.nome}` });
  const resumo = janela.getByRole('region', { name: 'Fatura selecionada' });
  await expect(resumo.getByText(`Fatura de ${atrasada.nome} de ${atrasada.ano}`)).toBeVisible();
  await resumo.getByRole('button', { name: 'Marcar como paga' }).click();
  await expect(resumo.getByRole('button', { name: 'Desmarcar pagamento' })).toBeVisible();
  await expect(resumo.getByText(`Fatura de ${atrasada.nome} de ${atrasada.ano}`)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(janela).toHaveCount(0);

  await expect(visual.getByText(`Fatura de ${seguinte.nome}`, { exact: true })).toBeVisible();
  await expect(visual.getByText(`Fatura de ${atrasada.nome}`, { exact: true })).toHaveCount(0);
});

test('enquanto a fatura é marcada como paga, o botão mantém o foco, não grava de novo e o Esc fecha a janela', async ({
  page,
}) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page, 10);
  await criarCompra(page, pessoa, cartao, { produto: 'ESTANTE TESTE', fatura: mesDaFatura(0).codigo });
  let gravacoes = 0;
  let soltar = () => {};
  const solta = new Promise<void>((pronto) => {
    soltar = pronto;
  });
  await page.route(/\/v1\/cartoes\/[^/]+\/faturas\/\d+\/\d+$/, async (rota) => {
    gravacoes++;
    await solta;
    await rota.continue();
  });
  await page.goto('/cartoes');
  await page.getByRole('button', { name: `Ver faturas de ${cartao.nome}` }).click();
  const janela = page.getByRole('dialog', { name: `Faturas · ${cartao.nome}` });
  const marcar = janela.getByRole('button', { name: 'Marcar como paga' });

  await marcar.click();
  await expect(marcar).toBeDisabled();
  await expect(marcar).toBeFocused();
  await page.keyboard.press('Enter');
  soltar();

  await expect(janela.getByRole('button', { name: 'Desmarcar pagamento' })).toBeFocused();
  expect(gravacoes).toBe(1);
  await page.keyboard.press('Escape');
  await expect(janela).toHaveCount(0);
});

test('se marcar a fatura como paga falhar, a tela avisa e o botão deixa tentar de novo', async ({ page }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page, 10);
  await criarCompra(page, pessoa, cartao, { produto: 'TAPETE TESTE', fatura: mesDaFatura(0).codigo });
  let foraDoAr = true;
  await page.route(/\/v1\/cartoes\/[^/]+\/faturas\/\d+\/\d+$/, (rota) =>
    foraDoAr ? rota.fulfill({ status: 500, json: {} }) : rota.continue(),
  );
  await page.goto('/cartoes');
  await page.getByRole('button', { name: `Ver faturas de ${cartao.nome}` }).click();
  const janela = page.getByRole('dialog', { name: `Faturas · ${cartao.nome}` });
  const marcar = janela.getByRole('button', { name: 'Marcar como paga' });

  await marcar.click();
  await expect(page.getByText('Não foi possível salvar a situação da fatura.')).toBeVisible();
  await expect(marcar).toBeEnabled();
  await expect(marcar).toBeFocused();

  foraDoAr = false;
  await page.keyboard.press('Enter');
  await expect(janela.getByRole('button', { name: 'Desmarcar pagamento' })).toBeVisible();
});

test('cartão sem compras não tem fatura em aberto, e cartão sem vencimento diz isso', async ({ page }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const vazio = await criarCartao(page, 10);
  const semVencimento = await criarCartao(page);
  await criarCompra(page, pessoa, semVencimento, { produto: 'MESA TESTE', fatura: mesDaFatura(2).codigo });
  await page.goto('/cartoes');
  await expect(noCartao(page, vazio.nome).getByText('Nenhuma fatura em aberto')).toBeVisible();
  await expect(noCartao(page, semVencimento.nome).getByText('Sem vencimento', { exact: true })).toBeVisible();
});

test('se as faturas em aberto falham, os cartões continuam na tela sem dizer que está tudo pago', async ({ page }) => {
  await entrar(page);
  const cartao = await criarCartao(page, 10);
  await page.route('**/v1/cartoes/faturas-em-aberto', (rota) => rota.fulfill({ status: 500, body: '{}' }));
  await page.goto('/cartoes');
  await expect(page.getByText('Não foi possível carregar as faturas em aberto.')).toBeVisible();
  await expect(noCartao(page, cartao.nome)).toBeVisible();
  await expect(page.getByText('Nenhuma fatura em aberto')).toHaveCount(0);
  await page.unroute('**/v1/cartoes/faturas-em-aberto');
  await page.getByRole('button', { name: /tentar/i }).click();
  await expect(noCartao(page, cartao.nome).getByText('Nenhuma fatura em aberto')).toBeVisible();
});

test('se a lista de cartões falha, avisa sem dizer que não há cartões e deixa tentar de novo', async ({ page }) => {
  await entrar(page);
  const cartao = await criarCartao(page, 10);
  await page.route('**/v1/cartoes', (rota) => rota.fulfill({ status: 500, body: '{}' }));
  await page.goto('/cartoes');
  await expect(page.getByText('Não foi possível carregar os cartões.')).toBeVisible();
  await expect(page.getByText('Nenhum cartão cadastrado.')).toHaveCount(0);
  await page.unroute('**/v1/cartoes');
  await page.getByRole('button', { name: /tentar/i }).click();
  await expect(noCartao(page, cartao.nome).getByText('Nenhuma fatura em aberto')).toBeVisible();
  await expect(page.getByText('Não foi possível carregar os cartões.')).toHaveCount(0);
});

test('se os cartões e as faturas falham, aparece um aviso só, o da lista', async ({ page }) => {
  await entrar(page);
  await page.route(/\/v1\/cartoes(\/faturas-em-aberto)?$/, (rota) => rota.fulfill({ status: 500, body: '{}' }));
  await page.goto('/cartoes');
  await expect(page.getByText('Não foi possível carregar os cartões.')).toBeVisible();
  await expect(page.getByText('Não foi possível carregar as faturas em aberto.')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(1);
});

test('desmarcar o pagamento devolve a fatura ao cartão, mesmo que a leitura antiga chegue depois', async ({ page }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page, 10);
  const atrasada = mesDaFatura(-1);
  const seguinte = mesDaFatura(0);
  await criarCompra(page, pessoa, cartao, { produto: 'CAMA TESTE', fatura: atrasada.codigo, parcelas: 2 });

  let segurar = false;
  let soltar = () => {};
  const solta = new Promise<void>((pronto) => {
    soltar = pronto;
  });
  await page.route('**/v1/cartoes/faturas-em-aberto', async (rota) => {
    const presa = segurar;
    segurar = false;
    const resposta = await rota.fetch();
    if (presa) await solta;
    await rota.fulfill({ response: resposta });
  });
  const leituraDasFaturas = () => page.waitForResponse('**/v1/cartoes/faturas-em-aberto');

  await page.goto('/cartoes');
  const visual = noCartao(page, cartao.nome);
  await expect(visual.getByText(`Fatura de ${atrasada.nome}`, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Ver faturas de ${cartao.nome}` }).click();
  const janela = page.getByRole('dialog', { name: `Faturas · ${cartao.nome}` });

  segurar = true;
  const pedidoAntigo = page.waitForRequest('**/v1/cartoes/faturas-em-aberto');
  await janela.getByRole('button', { name: 'Marcar como paga' }).click();
  await pedidoAntigo;
  const leituraNova = leituraDasFaturas();
  await janela.getByRole('button', { name: 'Desmarcar pagamento' }).click();
  await leituraNova;
  await expect(janela.getByRole('button', { name: 'Marcar como paga' })).toBeVisible();

  const leituraAntiga = leituraDasFaturas();
  soltar();
  const doAntigo = (await (await leituraAntiga).json()) as { cartaoId: string; mes: number }[];
  expect(doAntigo.find((f) => f.cartaoId === cartao.id)?.mes).toBe(Number(seguinte.numero));

  await page.keyboard.press('Escape');
  await expect(janela).toHaveCount(0);
  await expect(visual.getByText(`Fatura de ${atrasada.nome}`, { exact: true })).toBeVisible();
  await expect(visual.getByText(`Fatura de ${seguinte.nome}`, { exact: true })).toHaveCount(0);
});

test('desmarcar o pagamento faz o cartão voltar da seguinte para a fatura atrasada', async ({ page }) => {
  await entrar(page);
  const pessoa = await criarPessoa(page);
  const cartao = await criarCartao(page, 10);
  const atrasada = mesDaFatura(-1);
  const seguinte = mesDaFatura(0);
  await criarCompra(page, pessoa, cartao, { produto: 'ARMARIO TESTE', fatura: atrasada.codigo, parcelas: 2 });
  await page.goto('/cartoes');
  const visual = noCartao(page, cartao.nome);
  const daTela = page.getByRole('listitem', { includeHidden: true }).filter({ hasText: cartao.nome });
  await page.getByRole('button', { name: `Ver faturas de ${cartao.nome}` }).click();
  const janela = page.getByRole('dialog', { name: `Faturas · ${cartao.nome}` });
  await janela.getByRole('button', { name: 'Marcar como paga' }).click();
  await expect(daTela).toContainText(`Fatura de ${seguinte.nome}`);
  await janela.getByRole('button', { name: 'Desmarcar pagamento' }).click();
  await expect(daTela).toContainText(`Fatura de ${atrasada.nome}`);
  await page.keyboard.press('Escape');
  await expect(visual.getByText(`Atrasada: 10/${atrasada.numero}`)).toBeVisible();
});

test('os cartões não se cobrem nem passam da largura da tela', { tag: '@computador' }, async ({ page }, info) => {
  await entrar(page);
  const nomes = [(await criarCartao(page, 10)).nome, (await criarCartao(page, 5)).nome];
  const larguras = info.project.name === 'computador' ? [1366, 900, 620] : [360];
  for (const width of larguras) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto('/cartoes');
    for (const nome of nomes) await expect(noCartao(page, nome)).toBeVisible();
    const problemas = await page.getByRole('listitem').evaluateAll((itens) => {
      const caixas = itens.map((item) => item.getBoundingClientRect());
      const cobertos = caixas.filter((a, i) =>
        caixas.some(
          (b, j) =>
            j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1,
        ),
      ).length;
      return { cobertos, fora: caixas.filter((c) => c.right > document.documentElement.clientWidth).length };
    });
    expect(problemas, `${width}px`).toEqual({ cobertos: 0, fora: 0 });
  }
});
