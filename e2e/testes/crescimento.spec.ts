import { deflateSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { entrar, unico } from './apoio';

/** PNG liso de largura x altura, gerado na hora (dado inventado, sem foto de ninguém). */
function png(largura: number, altura: number): Buffer {
  const crcTabela = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = (crcTabela[(c ^ x) & 0xff] ?? 0) ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const bloco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados]);
    const tam = Buffer.alloc(4);
    tam.writeUInt32BE(dados.length);
    const soma = Buffer.alloc(4);
    soma.writeUInt32BE(crc(corpo));
    return Buffer.concat([tam, corpo, soma]);
  };
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(largura, 0);
  cab.writeUInt32BE(altura, 4);
  cab.set([8, 2, 0, 0, 0], 8);
  const linha = Buffer.concat([Buffer.from([0]), Buffer.alloc(largura * 3, 0xc8)]);
  const pixels = deflateSync(Buffer.concat(Array.from({ length: altura }, () => linha)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', cab),
    bloco('IDAT', pixels),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

function diasAtras(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('cadastra criança, pesagem e foto no diário e exame; peso inválido trava o salvar', async ({ page, request }) => {
  await entrar(page);
  await page.goto('/crescimento');

  // primeira vez no banco de teste: cria a família; depois ela já existe
  const nomeFamilia = page.getByLabel('Nome da família');
  const cadastrar = page.getByRole('button', { name: 'Cadastrar criança' });
  const maisOpcoes = page.getByRole('button', { name: 'Mais opções' });
  await expect(nomeFamilia.or(cadastrar).or(maisOpcoes).first()).toBeVisible();
  if (await nomeFamilia.isVisible()) {
    await nomeFamilia.fill('Família E2E');
    await page.getByRole('button', { name: 'Criar' }).click();
  }
  // família nova já abre o cadastro da primeira criança sozinha
  const novaCrianca = page.getByRole('dialog', { name: 'Nova criança' });
  await expect(novaCrianca.or(cadastrar).or(maisOpcoes).first()).toBeVisible();
  if (!(await novaCrianca.isVisible())) {
    if (await cadastrar.isVisible()) {
      await cadastrar.click();
    } else {
      await maisOpcoes.click();
      await page.getByRole('menuitem', { name: 'Nova criança' }).click();
    }
  }

  const nome = `Bebe${unico()}`;
  const criancaDialog = novaCrianca;
  await criancaDialog.getByLabel('Nome', { exact: true }).fill(`${nome} Teste`);
  await criancaDialog.getByLabel('Nascimento').fill(diasAtras(60));
  await criancaDialog.getByLabel('Menina').check();
  await criancaDialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(criancaDialog).toBeHidden();

  // com mais de uma criança aparece um chip por criança (o nome exato evita o cartão "Oi …!" do Início)
  const chip = page.getByRole('button', { name: nome, exact: true });
  if ((await chip.count()) > 0) await chip.click();
  await expect(page.getByText(`${nome} Teste`, { exact: true }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Diário' }).click();
  await page.getByRole('button', { name: 'Registrar' }).click();

  const registro = page.getByRole('dialog');
  await registro.getByRole('button', { name: 'Pesagem' }).click();
  const peso = registro.getByLabel('Peso (kg)');
  const salvar = registro.getByRole('button', { name: 'Salvar' });

  await peso.fill('5,1kg');
  await expect(registro.getByText('Use só números, ex.: 3,25')).toBeVisible();
  await expect(salvar).toBeDisabled();

  await peso.fill('5,1');
  await expect(salvar).toBeEnabled();
  await salvar.click();
  await expect(registro).toBeHidden();

  await expect(page.getByText(/5,100 kg/)).toBeVisible();

  // foto: abre na tela com o login (cookie só das fotos), com endereço fixo; sem login a API recusa
  await page.getByRole('button', { name: 'Registrar' }).click();
  const momento = page.getByRole('dialog');
  await momento.getByRole('button', { name: 'Momento' }).click();
  await momento.getByLabel('O que aconteceu?').fill('Primeiro sorriso');
  await momento
    .locator('input[type="file"]')
    .setInputFiles({ name: 'sorriso.png', mimeType: 'image/png', buffer: png(40, 30) });
  await expect(momento.getByRole('button', { name: 'Tirar esta foto' })).toBeVisible();
  await momento.getByRole('button', { name: 'Salvar' }).click();
  await expect(momento).toBeHidden();
  const foto = page.getByRole('button', { name: 'Ver foto' }).locator('img').first();
  await expect(foto).toHaveAttribute('src', /\/casa-api\/v1\/crescimento\/fotos\/[^/]+\/arquivo\?v=MEDIA$/);
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(40);
  const endereco = (await foto.getAttribute('src')) ?? '';
  expect((await request.get(endereco)).status()).toBe(401);

  // exame em PDF: envia, aparece na lista e abre ao clicar (o arquivo vem com login, por um endereço blob:)
  await page.getByRole('tab', { name: 'Exames' }).click();
  await expect(page.getByText('Nenhum exame guardado')).toBeVisible();
  await page.getByLabel('Arquivo do exame').setInputFiles({
    name: 'hemograma_completo.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n1 0 obj <<>> endobj\ntrailer <<>>\n%%EOF\n'),
  });
  const envio = page.getByRole('dialog', { name: 'Enviar exame' });
  await expect(envio.getByLabel('Nome do exame')).toHaveValue('hemograma completo');
  await envio.getByRole('button', { name: 'Enviar' }).click();
  await expect(envio).toBeHidden();
  await page.getByRole('button', { name: 'Ver exame hemograma completo' }).click();
  const visor = page.getByRole('dialog', { name: 'hemograma completo' });
  await expect(visor.getByRole('link', { name: 'Baixar' })).toHaveAttribute('href', /^blob:/);
  await visor.getByRole('button', { name: 'Fechar' }).click();
  await expect(visor).toBeHidden();

  // excluir pede confirmação no diálogo do app
  await page.getByRole('button', { name: 'Ver exame hemograma completo' }).click();
  await visor.getByRole('button', { name: 'Excluir' }).click();
  const confirmar = page.getByRole('dialog', { name: 'Excluir exame' });
  await confirmar.getByRole('button', { name: 'Excluir' }).click();
  await expect(confirmar).toBeHidden();
  await expect(visor).toBeHidden();
  await expect(page.getByText('Nenhum exame guardado')).toBeVisible();

  // sair apaga o cookie das fotos: a mesma página já não abre a foto (sem o cache, que só some em https)
  const abrirFoto = () => page.evaluate(async (u) => (await fetch(u, { cache: 'no-store' })).status, endereco);
  expect(await abrirFoto()).toBe(200);
  const fechou = page.waitForResponse((r) => r.url().endsWith('/fotos/sessao') && r.request().method() === 'DELETE');
  const sair = page.getByRole('button', { name: 'Sair', exact: true });
  if (!(await sair.isVisible())) {
    await page.getByRole('button', { name: /^Conta de / }).click();
    await page.getByRole('menuitem', { name: 'Sair' }).click();
  } else {
    await sair.click();
  }
  expect((await fechou).status()).toBe(204);
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  expect(await abrirFoto()).toBe(401);
});
