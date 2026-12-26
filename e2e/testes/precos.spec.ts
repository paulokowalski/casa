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
  await linhas.nth(2).getByRole('button', { name: 'Ações da oferta Buscapé' }).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Comprei']);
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

const DIA = 24 * HORA;
const diaISO = (dias: number) => new Date(Date.now() + dias * DIA).toLocaleDateString('en-CA');
const diaMes = (dias: number) => diaISO(dias).slice(5).split('-').reverse().join('/');
const dataBR = (dias: number) => diaISO(dias).split('-').reverse().join('/');
const linhaDaCompra = (page: Page, texto: string) =>
  page.getByRole('row').or(page.getByRole('listitem')).filter({ hasText: texto });

async function abrirAcao(page: Page, dono: Locator | Page, menu: string | RegExp, acao: string) {
  await dono.getByRole('button', { name: menu }).click();
  await page.getByRole('menuitem', { name: acao, exact: true }).click();
}

test('comprei: registra com a vigia, edita, desfaz, e sem a vigia o produto fica pausado', async ({ page }) => {
  await entrar(page);
  await page.goto('/precos');
  const nome = `Produto E2E ${unico()}`;
  await page.getByRole('button', { name: 'Novo produto' }).first().click();
  const form = page.getByRole('dialog', { name: 'Novo produto' });
  await form.getByLabel('Nome').fill(nome);
  await form.getByLabel('O que pesquisar').fill('console e2e');
  await form.getByRole('button', { name: 'Cadastrar produto' }).click();
  await expect(form).toBeHidden();

  await abrirAcao(page, page, `Ações do produto ${nome}`, 'Comprei');
  const comprei = page.getByRole('dialog', { name: 'Comprei' });
  await expect(comprei.getByLabel('Valor pago (R$)')).toHaveValue('');
  await expect(comprei.getByLabel('Data da compra')).toHaveValue(diaISO(0));
  await comprei.getByLabel('Valor pago (R$)').pressSequentially('1.234,56');
  await comprei.getByLabel('Loja').fill('Loja Teste');
  await comprei.getByRole('checkbox').check();
  await comprei.getByRole('button', { name: 'Registrar compra' }).click();
  await expect(comprei).toBeHidden();
  await expect(page.getByText(`Compra registrada. "${nome}" continua sendo buscado até ${diaMes(7)}.`)).toBeVisible();

  const linha = linhaDaCompra(page, nome);
  await expect(linha).toContainText('1.234,56');
  await expect(linha).toContainText('Loja Teste');
  await expect(linha).toContainText('sem média na época');
  await expect(linha).toContainText(`Vigiando até ${diaMes(7)}`);
  await expect(cartaoDo(page, nome)).toContainText(/Comprado por R\$\s1\.234,56, vigiando até/);

  await abrirAcao(page, linha, /^Ações da compra/, 'Editar');
  const edicao = page.getByRole('dialog', { name: 'Editar compra' });
  await expect(edicao.getByLabel('Valor pago (R$)')).toHaveValue('1.234,56');
  await expect(edicao.getByRole('checkbox')).toHaveCount(0);
  await expect(edicao).toContainText('Mudar a data muda também o prazo da vigia.');
  await edicao.getByLabel('Data da compra').fill(diaISO(-8));
  await edicao.getByLabel('Loja').fill('');
  await edicao.getByRole('button', { name: 'Salvar' }).click();
  await expect(edicao).toBeHidden();
  await expect(page.getByText(`Compra atualizada. O prazo da vigia já passou e "${nome}" foi pausado.`)).toBeVisible();
  await expect(linha).toContainText(dataBR(-8));
  await expect(linha).not.toContainText('Vigiando');
  await expect(linha).not.toContainText('Loja Teste');
  await expect(page.getByRole('heading', { name: nome, exact: true })).toHaveCount(0);

  await abrirAcao(page, linha, /^Ações da compra/, 'Desfazer compra');
  await page.getByRole('dialog', { name: 'Desfazer compra' }).getByRole('button', { name: 'Desfazer compra' }).click();
  await expect(page.getByText('Compra desfeita.')).toBeVisible();
  await expect(linha.filter({ hasText: '1.234,56' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: nome, exact: true })).toHaveCount(0);

  await abrirAcao(page, page, `Ações do produto ${nome}`, 'Retomar monitoramento');
  await expect(page.getByRole('heading', { name: nome, exact: true })).toBeVisible();
  await abrirAcao(page, page, `Ações do produto ${nome}`, 'Comprei');
  await comprei.getByLabel('Valor pago (R$)').fill('10');
  await expect(comprei).toContainText('O produto fica pausado');
  await comprei.getByRole('button', { name: 'Registrar compra' }).click();
  await expect(page.getByText(`Compra registrada. "${nome}" foi pausado.`)).toBeVisible();
  await expect(page.getByRole('heading', { name: nome, exact: true })).toHaveCount(0);
});

function compraFalsa(id: number, campos: object = {}) {
  return {
    id,
    produtoId: 1,
    produto: 'Produto Teste',
    loja: 'Loja Teste',
    valorPago: 1000,
    mediaDaEpoca: null,
    compradoEm: diaISO(-1),
    vigiarAte: null,
    ...campos,
  };
}

async function comprasFalsas(
  page: Page,
  lista: object[],
  responder: (metodo: string) => { status?: number; json?: object },
) {
  const pedidos: { metodo: string; url: string; corpo: unknown }[] = [];
  await page.route(/\/v1\/precos\/compras/, (route) => {
    const pedido = route.request();
    if (pedido.method() === 'GET') return route.fulfill({ json: lista });
    pedidos.push({ metodo: pedido.method(), url: pedido.url(), corpo: pedido.postDataJSON() });
    return route.fulfill(responder(pedido.method()));
  });
  return pedidos;
}

test('comprei na oferta traz o preço cheio e confere valor, data e vigia', async ({ page }) => {
  const inter = ofertaFalsa(3752.96, {
    loja: null,
    fonte: 'Inter Shop',
    cashback: { precoCheio: 3950.48, percentual: 5, valor: 197.52 },
  });
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(7, 'Produto Cashback', { ultimo: inter, fontes: [inter, ofertaFalsa(3900)] }),
    produtoFalso(8, 'Produto Velho', { recente: false }),
  ]);
  let status = 503;
  const pedidos = await comprasFalsas(page, [], () =>
    status === 503 ? { status, json: { mensagem: 'Banco fora do ar' } } : { status, json: compraFalsa(1) },
  );
  await page.goto('/precos');
  const dialogo = page.getByRole('dialog', { name: 'Comprei' });
  const valor = dialogo.getByLabel('Valor pago (R$)');
  const data = dialogo.getByLabel('Data da compra');
  const vigiar = dialogo.getByRole('checkbox', { name: 'Vigiar por 7 dias depois da compra' });
  const registrar = dialogo.getByRole('button', { name: 'Registrar compra' });
  const cancelar = async () => {
    await dialogo.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialogo).toBeHidden();
  };

  await abrirAcao(page, cartaoDo(page, 'Produto Velho'), 'Ações da oferta Buscapé', 'Comprei');
  await expect(valor).toHaveValue('');
  await cancelar();
  await abrirAcao(page, cartaoDo(page, 'Produto Cashback'), 'Ações da oferta Buscapé', 'Comprei');
  await expect(valor).toHaveValue('3.900,00');
  await cancelar();
  await abrirAcao(page, page, 'Ações do produto Produto Cashback', 'Comprei');
  await expect(valor).toHaveValue('3.950,48');
  await expect(dialogo.getByLabel('Loja')).toHaveValue('Inter Shop');
  await expect(vigiar).not.toBeChecked();
  await expect(registrar).toBeEnabled();

  for (let i = 0; i < '3.950,48'.length; i++) await valor.press('Backspace');
  await expect(valor).toHaveValue('');
  await expect(registrar).toBeDisabled();
  await valor.pressSequentially('0,00');
  await expect(dialogo.getByText('De 0,01 a 1.000.000. Ex.: 1.234,50')).toBeVisible();
  await expect(registrar).toBeDisabled();
  await valor.fill('3.899,90');
  await expect(registrar).toBeEnabled();

  await vigiar.check();
  await expect(dialogo).toContainText(`O robô continua buscando até ${diaMes(7)}`);
  await data.fill(diaISO(1));
  await expect(dialogo.getByText('Não pode ser depois de hoje')).toBeVisible();
  await expect(registrar).toBeDisabled();
  await data.fill(diaISO(-8));
  await expect(vigiar).toBeDisabled();
  await expect(vigiar).not.toBeChecked();
  await expect(registrar).toBeEnabled();
  await data.fill('');
  await expect(registrar).toBeDisabled();
  await data.click();
  await data.press('Home');
  await data.pressSequentially('03');
  await dialogo.getByLabel('Loja').click();
  await expect(dialogo.getByText('Complete a data')).toBeVisible();
  await expect(registrar).toBeDisabled();
  await data.fill(diaISO(-7));
  await expect(vigiar).toBeChecked();
  await expect(dialogo).toContainText(`O robô continua buscando até ${diaMes(0)}`);

  await registrar.click();
  await expect(dialogo.getByText('Banco fora do ar')).toBeVisible();
  await expect(valor).toHaveValue('3.899,90');
  status = 201;
  await registrar.click();
  await expect(dialogo).toBeHidden();
  expect(pedidos).toHaveLength(2);
  expect(pedidos[1].corpo).toEqual({
    produtoId: 7,
    vigiar: true,
    compra: { valorPago: 3899.9, loja: 'Inter Shop', compradoEm: diaISO(-7) },
  });
});

test('comprados comparam com a média da época e desfazer que falha dá para repetir', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [
    produtoFalso(1, 'Produto Barato', {}, { vigia: { valorPago: 950, ate: diaISO(2) } }),
    produtoFalso(2, 'Produto Caro', {}, { vigia: { valorPago: 900, ate: diaISO(0) } }),
  ]);
  let falhar = true;
  const pedidos = await comprasFalsas(
    page,
    [
      compraFalsa(1, { produto: 'Compra Barata', valorPago: 750, mediaDaEpoca: 1000, vigiarAte: diaISO(0) }),
      compraFalsa(2, { produto: 'Compra Cara', valorPago: 1100, mediaDaEpoca: 1000, vigiarAte: diaISO(-1) }),
      compraFalsa(3, { produto: 'Compra Excluída', produtoId: null, loja: null, compradoEm: diaISO(-400) }),
    ],
    (metodo) => {
      if (metodo === 'PUT') return { json: compraFalsa(3) };
      return falhar ? { status: 503, json: { mensagem: 'Banco fora do ar' } } : { status: 204 };
    },
  );
  await page.goto('/precos');

  await expect(cartaoDo(page, 'Produto Barato')).toContainText(
    /Comprado por R\$\s950, vigiando até \d\d\/\d\d\. Agora está R\$\s50 mais barato: R\$\s900 em Loja Teste\./,
  );
  await expect(cartaoDo(page, 'Produto Caro')).toContainText(/Comprado por R\$\s900, vigiando até/);
  await expect(cartaoDo(page, 'Produto Caro')).not.toContainText('mais barato:');

  await expect(linhaDaCompra(page, 'Compra Barata')).toContainText('25% abaixo da média da época');
  await expect(linhaDaCompra(page, 'Compra Barata')).toContainText(`Vigiando até ${diaMes(0)}`);
  await expect(linhaDaCompra(page, 'Compra Cara')).toContainText('10% acima da média da época');
  await expect(linhaDaCompra(page, 'Compra Cara')).not.toContainText('Vigiando');
  await expect(linhaDaCompra(page, 'Compra Excluída')).toContainText('sem média na época');

  await abrirAcao(page, linhaDaCompra(page, 'Compra Cara'), /^Ações da compra/, 'Desfazer compra');
  const pergunta = page.getByRole('dialog', { name: 'Desfazer compra' });
  await expect(pergunta).toContainText('Compra Cara');
  await pergunta.getByRole('button', { name: 'Desfazer compra' }).click();
  await expect(pergunta.getByText('Banco fora do ar')).toBeVisible();
  falhar = false;
  await pergunta.getByRole('button', { name: 'Desfazer compra' }).click();
  await expect(pergunta).toBeHidden();

  await abrirAcao(page, linhaDaCompra(page, 'Compra Excluída'), /^Ações da compra/, 'Editar');
  const edicao = page.getByRole('dialog', { name: 'Editar compra' });
  await expect(edicao).toContainText('Compra Excluída');
  await expect(edicao).not.toContainText('prazo da vigia');
  await edicao.getByLabel('Data da compra').fill(diaISO(-401));
  await expect(edicao.getByText('Confira o ano')).toBeVisible();
  await expect(edicao.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  await edicao.getByLabel('Data da compra').fill(diaISO(-400));
  await edicao.getByLabel('Valor pago (R$)').fill('999,90');
  await edicao.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Compra atualizada.', { exact: true })).toBeVisible();
  expect(pedidos.map(({ metodo, url }) => `${metodo} ${url.split('/compras/')[1]}`)).toEqual([
    'DELETE 2',
    'DELETE 2',
    'PUT 3',
  ]);
  expect(pedidos[2].corpo).toEqual({ valorPago: 999.9, loja: null, compradoEm: diaISO(-400) });
});

test('se a lista de comprados falha, os preços continuam na tela e dá para tentar de novo', async ({ page }) => {
  await entrar(page);
  await painelFalso(page, [produtoFalso(1, 'Produto Teste')]);
  let fora = true;
  await page.route(/\/v1\/precos\/compras/, (route) =>
    fora
      ? route.fulfill({ status: 503, json: { mensagem: 'Produtos comprados indisponíveis (Postgres)' } })
      : route.fulfill({ json: [compraFalsa(1)] }),
  );
  await page.goto('/precos');
  const lista = page.getByRole('heading', { name: 'Comprados' });
  await expect(page.getByText('Produtos comprados indisponíveis (Postgres)')).toBeVisible();
  await expect(cartaoDo(page, 'Produto Teste')).toBeVisible();
  await expect(lista).toHaveCount(0);
  fora = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(lista).toBeVisible();
  await expect(page.getByText('Produtos comprados indisponíveis (Postgres)')).toHaveCount(0);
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
