import { expect, test, type Locator, type Page } from '@playwright/test';
import { entrar, unico } from './apoio';

test('cadastra produto, pausa, retoma e exclui', async ({ page }) => {
  await entrar(page);
  await page.goto('/precos');

  await page.getByRole('button', { name: 'Novo produto' }).first().click();
  const form = page.getByRole('dialog', { name: 'Novo produto' });
  const nome = `Produto E2E ${unico()}`;
  await form.getByLabel('Nome').fill(nome);
  await form.getByLabel('O que pesquisar').fill('console e2e');
  await form.getByLabel('Palavras obrigatórias').fill('console, 1 TB');
  await form.getByLabel('Palavras proibidas').fill('usado');

  const alvo = form.getByLabel('Preço-alvo (R$)');
  const minimo = form.getByLabel('Ignorar abaixo de (R$)');
  const cadastrar = form.getByRole('button', { name: 'Cadastrar produto' });
  await alvo.fill('3.999,90');
  await minimo.fill('4.000');
  await expect(form.getByText('Precisa ser menor que o alvo')).toBeVisible();
  await expect(cadastrar).toBeDisabled();
  await minimo.fill('1.000');
  await cadastrar.click();
  await expect(form).toBeHidden();

  const titulo = page.getByRole('heading', { name: nome, exact: true });
  await expect(titulo).toBeVisible();
  const filtros = titulo.locator('xpath=ancestor::*[.//dl][1]//dl');
  await expect(filtros.locator('dt:text-is("Precisa ter") + dd')).toHaveText('console, 1tb');
  await expect(filtros.locator('dt:text-is("Ignora abaixo de") + dd')).toHaveText(/^R\$\s1\.000$/);

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Pausar monitoramento' }).click();
  await expect(page.getByRole('heading', { name: 'Produtos pausados' })).toBeVisible();
  await expect(titulo).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Retomar monitoramento' }).click();
  await expect(titulo).toBeVisible();

  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  const confirmar = page.getByRole('dialog', { name: 'Excluir produto' });
  await confirmar.getByRole('button', { name: 'Excluir' }).click();
  await expect(confirmar).toBeHidden();
  await expect(page.getByText(nome, { exact: true })).toHaveCount(0);
});

const HORA = 3_600_000;
const haHoras = (horas: number) => new Date(Date.now() - horas * HORA).toISOString();

function ofertaFalsa(preco: number, campos: object = {}) {
  return {
    em: haHoras(3),
    preco,
    loja: 'Loja Teste',
    fonte: 'Buscapé',
    titulo: 'Console Teste 1TB',
    url: 'https://loja.teste/1',
    cashback: null,
    ...campos,
  };
}

function produtoFalso(id: number, nome: string, resumo: object | null = {}, campos: object = {}) {
  const ultimo = ofertaFalsa(900);
  return {
    id,
    nome,
    ativo: true,
    termoBusca: 'console',
    deveConter: ['console'],
    naoConter: [],
    precoAlvo: null,
    precoMinimo: null,
    quedaPct: 10,
    falhasSeguidas: 0,
    resumo: resumo && {
      ultimo,
      minimo: ultimo,
      maximo: 1200,
      media30Dias: 1000,
      buscasDaMedia: 20,
      buscas: 20,
      fontes: [ultimo],
      recente: true,
      trintaDias: null,
      noventaDias: null,
      ...resumo,
    },
    pontos: [
      { em: haHoras(27), preco: 1000, loja: 'Loja Teste' },
      { em: haHoras(3), preco: 900, loja: 'Loja Teste' },
    ],
    ...campos,
  };
}

async function painelFalso(page: Page, produtos: object[]) {
  const estado = { produtos };
  await page.route(/\/v1\/precos\?/, (route) =>
    route.fulfill({
      json: {
        geradoEm: haHoras(3),
        intervaloHoras: 3,
        desatualizado: false,
        dias: 30,
        agrupamento: 'busca',
        minimoDaMedia: 8,
        produtos: estado.produtos,
        alertas: [],
      },
    }),
  );
  return estado;
}

function cartaoDo(page: Page, nome: string): Locator {
  return page.locator('[id^="produto-"]').filter({ has: page.getByRole('heading', { name: nome, exact: true }) });
}

test('com a API de verdade, produto sumido fica sem preço recente e com o aviso das buscas', async ({ page }) => {
  await entrar(page);
  await page.goto('/precos');

  const sumido = cartaoDo(page, 'E2E SUMIDO');
  await expect(sumido.getByRole('alert')).toContainText('O robô procurou 5 vezes seguidas e não achou.');
  await expect(sumido.getByText(/sem preço recente · último R\$\s100 em/)).toBeVisible();
  await expect(sumido.getByText('9 buscas', { exact: true })).toBeVisible();
  await expect(valeComprar(page, 'E2E SUMIDO')).toHaveCount(0);
  await expect(valeComprar(page, 'E2E PRODUTO')).toHaveText(
    /^Ainda sem base para dizerR\$\s950,50; há 2 dias com preço, de 7 para comparar\.$/,
  );

  const errado = cartaoDo(page, 'E2E ANUNCIO ERRADO');
  await expect(errado.getByText('ainda sem média: 2 de 8 buscas')).toBeVisible();
  await errado.getByRole('button', { name: 'Ações da oferta Buscapé' }).click();
  await page.getByRole('menuitem', { name: 'Não é este produto' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Não é este produto' });
  await expect(dialogo.getByRole('radio')).toHaveCount(2);
  await dialogo.getByRole('radio', { name: 'vitrine tira 1 anúncio e 2 preços' }).check();
  await expect(dialogo.getByRole('list', { name: 'Anúncios que saem' }).getByRole('listitem')).toHaveText([
    'Console 1TB Vitríne',
  ]);
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toBeHidden();
});

test('o preço diz há quanto tempo foi visto, e o antigo sai dos destaques', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Produto Novo', {}, { precoAlvo: 950 }),
    produtoFalso(
      2,
      'Produto Velho',
      { recente: false, ultimo: ofertaFalsa(800, { em: haHoras(90) }) },
      { precoAlvo: 950 },
    ),
  ]);
  await page.goto('/precos');

  await expect(cartaoDo(page, 'Produto Novo').getByText('Loja Teste (Buscapé) · visto há 3 h')).toBeVisible();
  await expect(cartaoDo(page, 'Produto Novo').getByText('No alvo!')).toBeVisible();
  const velho = cartaoDo(page, 'Produto Velho');
  await expect(velho.getByText(/sem preço recente · último R\$\s800 em/)).toBeVisible();
  await expect(velho.getByText('No alvo!')).toHaveCount(0);
  await expect(page.getByText(/no alvo: R\$\s900/)).toBeVisible();
  await expect(page.getByText(/no alvo: R\$\s800/)).toHaveCount(0);
});

const TRINTA_DIAS = { menor: 880.5, maior: 1400, media: 1200, dias: 20 };

const valeComprar = (page: Page, nome: string) =>
  cartaoDo(page, nome).getByRole('region', { name: 'Vale comprar agora?' });

test('cada produto diz se vale comprar agora, com os números', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Produto Bom', { ultimo: ofertaFalsa(1000), trintaDias: TRINTA_DIAS }),
    produtoFalso(2, 'Produto Alvo', { trintaDias: TRINTA_DIAS }, { precoAlvo: 900 }),
    produtoFalso(3, 'Produto Caro', { ultimo: ofertaFalsa(1320), trintaDias: TRINTA_DIAS }),
    produtoFalso(4, 'Produto Recente', { trintaDias: { ...TRINTA_DIAS, dias: 6 } }),
    produtoFalso(5, 'Produto Velho', { recente: false, trintaDias: TRINTA_DIAS }),
  ]);
  await page.goto('/precos');

  await expect(valeComprar(page, 'Produto Bom')).toHaveText(
    /^BomR\$\s1\.000; em 30 dias, o melhor preço do dia foi de R\$\s880,50 a R\$\s1\.400\.$/,
  );
  await expect(valeComprar(page, 'Produto Alvo')).toHaveText(/^No alvoR\$\s900; em 30 dias/);
  await expect(valeComprar(page, 'Produto Caro')).toHaveText(/^CaroR\$\s1\.320; em 30 dias/);
  await expect(valeComprar(page, 'Produto Recente')).toHaveText(
    /^Ainda sem base para dizerR\$\s900; há 6 dias com preço, de 7 para comparar\.$/,
  );
  await expect(cartaoDo(page, 'Produto Velho')).toContainText('sem preço recente');
  await expect(valeComprar(page, 'Produto Velho')).toHaveCount(0);
});

async function editar(page: Page, nome: string) {
  await page.getByRole('button', { name: `Ações do produto ${nome}` }).click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  return page.getByRole('dialog', { name: 'Editar produto' });
}

test('o menor de 90 dias só vira alvo quando a pessoa toca', async ({ page }) => {
  const noventaDias = { menor: 899.9, maior: 1400, media: 1200, dias: 7 };
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Produto Antigo', { noventaDias }, { precoAlvo: 800 }),
    produtoFalso(2, 'Produto Recente', { noventaDias: { ...noventaDias, dias: 6 } }),
  ]);
  const pedidos: { precoAlvo: number }[] = [];
  await page.route(/\/v1\/precos\/produtos\/1$/, (route) => {
    pedidos.push(route.request().postDataJSON());
    return route.fulfill({ json: produtoFalso(1, 'Produto Antigo', null) });
  });
  await page.goto('/precos');

  let form = await editar(page, 'Produto Recente');
  await expect(form.getByLabel('Preço-alvo (R$)')).toBeVisible();
  await expect(form.getByText(/Menor em 90 dias/)).toHaveCount(0);
  await form.getByRole('button', { name: 'Cancelar' }).click();
  await expect(form).toBeHidden();

  form = await editar(page, 'Produto Antigo');
  const alvo = form.getByLabel('Preço-alvo (R$)');
  const usar = form.getByRole('button', { name: 'Usar como alvo' });
  await expect(form.getByText(/^Menor em 90 dias: R\$\s899,90$/)).toBeVisible();
  await expect(alvo).toHaveValue('800');
  await form.getByLabel('Ignorar abaixo de (R$)').fill('950');
  await expect(usar).toHaveCount(0);
  await form.getByLabel('Ignorar abaixo de (R$)').fill('');
  await usar.click();
  await expect(alvo).toHaveValue('899,9');
  await expect(usar).toHaveCount(0);
  await expect(form.getByText(/^Menor em 90 dias: R\$\s899,90, já é o alvo$/)).toBeVisible();
  await form.getByRole('button', { name: 'Salvar' }).click();
  await expect(form).toBeHidden();
  expect(pedidos.map((p) => p.precoAlvo)).toEqual([899.9]);
});

test('produto novo que o robô procurou e não achou diz o que conferir', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Nunca Achado', null, { falhasSeguidas: 1, pontos: [] }),
    produtoFalso(2, 'Recém Criado', null, { pontos: [] }),
  ]);
  await page.goto('/precos');

  await expect(cartaoDo(page, 'Nunca Achado')).toContainText('O robô procurou 1 vez e não achou.');
  await expect(cartaoDo(page, 'Recém Criado')).toContainText('Ainda sem buscas');
});

test('oferta com cashback mostra quanto se paga na hora, no celular também', async ({ page }) => {
  const inter = ofertaFalsa(3752.96, {
    fonte: 'Inter Shop',
    cashback: { precoCheio: 3950.48, percentual: 5, valor: 197.52 },
  });
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Produto Cashback', { ultimo: inter, fontes: [inter, ofertaFalsa(3900, { titulo: null })] }),
  ]);
  await page.goto('/precos');

  const linhas = cartaoDo(page, 'Produto Cashback').getByRole('row');
  await expect(linhas.nth(1).getByText(/R\$\s3\.950,48 na hora, 5% de volta/)).toBeVisible();
  await expect(linhas.nth(1).getByRole('button', { name: 'Ações da oferta Inter Shop' })).toBeVisible();
  await expect(linhas.nth(2)).toContainText('Buscapé');
  await expect(linhas.nth(2).getByText(/na hora/)).toHaveCount(0);
  await expect(linhas.nth(2).getByRole('button')).toHaveCount(0);
});

const ERRADO = 'Console Teste 1TB Vitrine';

async function comAnuncioErrado(page: Page) {
  const menor = ofertaFalsa(500, { titulo: ERRADO });
  const estado = await painelFalso(page, [produtoFalso(7, 'Produto Errado', { minimo: menor })]);
  await page.goto('/precos');
  await page.getByRole('button', { name: 'Ações do produto Produto Errado' }).click();
  await page.getByRole('menuitem', { name: 'O menor já visto não é este produto' }).click();
  return { estado, dialogo: page.getByRole('dialog', { name: 'Não é este produto' }) };
}

test('anúncio errado: escolhe a palavra, vê o que sai e apaga', async ({ page }) => {
  await entrar(page);
  const pedidos: unknown[] = [];
  let recusar = true;
  await page.route(/\/v1\/precos\/produtos\/7\/palavras-do-anuncio/, (route) => {
    expect(new URL(route.request().url()).searchParams.get('titulo')).toBe(ERRADO);
    return route.fulfill({
      json: [
        { palavra: 'teste', precos: 30, anuncios: ['Console Teste 1TB', ERRADO] },
        { palavra: 'vitrine', precos: 1, anuncios: [ERRADO] },
      ],
    });
  });
  await page.route(/\/v1\/precos\/produtos\/7\/palavras-proibidas/, (route) => {
    pedidos.push(route.request().postDataJSON());
    return recusar
      ? route.fulfill({ status: 400, json: { mensagem: 'Recusado no teste' } })
      : route.fulfill({ json: { precosApagados: 1 } });
  });
  const { estado, dialogo } = await comAnuncioErrado(page);

  const apagar = dialogo.getByRole('button', { name: 'Proibir e apagar' });
  await expect(dialogo.getByRole('radio')).toHaveCount(2);
  await expect(apagar).toBeDisabled();
  await dialogo.getByRole('radio', { name: 'teste tira 2 anúncios e 30 preços' }).check();
  await expect(dialogo.getByRole('listitem')).toHaveText(['Console Teste 1TB', ERRADO]);
  await dialogo.getByRole('radio', { name: 'vitrine tira 1 anúncio e 1 preço' }).check();
  await expect(dialogo.getByRole('listitem')).toHaveText([ERRADO]);

  await apagar.click();
  await expect(dialogo.getByRole('alert')).toHaveText('Recusado no teste');
  await expect(dialogo.getByRole('radio', { name: /^vitrine/ })).toBeChecked();

  recusar = false;
  estado.produtos = [produtoFalso(7, 'Produto Errado', {}, { naoConter: ['vitrine'] })];
  await apagar.click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByText('"vitrine" virou palavra proibida e 1 preço saiu do histórico.')).toBeVisible();
  await expect(cartaoDo(page, 'Produto Errado').locator('dt:text-is("Não pode ter") + dd')).toHaveText('vitrine');
  expect(pedidos).toEqual([{ palavra: 'vitrine' }, { palavra: 'vitrine' }]);
});

test('anúncio errado: leitura que falha dá para repetir, e sem palavra livre não há o que apagar', async ({ page }) => {
  await entrar(page);
  let falhar = true;
  let responder = () => {};
  const liberado = new Promise<void>((resolve) => {
    responder = resolve;
  });
  await page.route(/\/v1\/precos\/produtos\/7\/palavras-do-anuncio/, async (route) => {
    await liberado;
    return falhar
      ? route.fulfill({ status: 503, json: { mensagem: 'Sem banco no teste' } })
      : route.fulfill({ json: [] });
  });
  const { dialogo } = await comAnuncioErrado(page);

  await expect(dialogo.getByRole('button', { name: 'Proibir e apagar' })).toBeDisabled();
  await expect(dialogo.getByText(/Todas as palavras/)).toHaveCount(0);
  responder();

  await expect(dialogo.getByText('Sem banco no teste')).toBeVisible();
  falhar = false;
  await dialogo.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(dialogo.getByText(/Todas as palavras deste anúncio fazem parte da busca/)).toBeVisible();
  await expect(dialogo.getByText('Sem banco no teste')).toHaveCount(0);
  await expect(dialogo.getByRole('button', { name: 'Proibir e apagar' })).toBeDisabled();
});

test('pausar manda só a pausa, e a recusa da API aparece', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [produtoFalso(7, 'Produto Pausa')]);
  const pedidos: unknown[] = [];
  await page.route(/\/v1\/precos\/produtos\/7\/ativo/, (route) => {
    pedidos.push(route.request().postDataJSON());
    return route.fulfill({ status: 404, json: { mensagem: 'Recusado no teste' } });
  });
  await page.goto('/precos');

  await page.getByRole('button', { name: 'Ações do produto Produto Pausa' }).click();
  await page.getByRole('menuitem', { name: 'Pausar monitoramento' }).click();
  await expect(page.getByText(/Recusado no teste/)).toBeVisible();
  await expect(cartaoDo(page, 'Produto Pausa')).toBeVisible();
  expect(pedidos).toEqual([{ ativo: false }]);
});

test('abrir com o produto no endereço rola até o cartão dele e limpa o endereço', async ({ page }) => {
  await entrar(page);
  const nomes = ['Produto Um', 'Produto Dois', 'Produto Três', 'Produto Quatro'];
  await painelFalso(
    page,
    nomes.map((nome, i) => produtoFalso(i + 1, nome)),
  );
  await page.goto('/precos?produto=3');
  await expect(page.getByRole('heading', { name: 'Produto Três', exact: true })).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Produto Um', exact: true })).not.toBeInViewport();
  await expect(page).toHaveURL(/\/precos$/);

  await page.goto('/precos?produto=999');
  await expect(page.getByRole('heading', { name: 'Produto Um', exact: true })).toBeInViewport();
  await expect(page).toHaveURL(/\/precos$/);
});
