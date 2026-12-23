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
  await expect(page.getByRole('tab', { name: 'Diário', selected: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Como estou crescendo' })).toHaveCount(0);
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
  const fotosDemais = Array.from({ length: 31 }, (_, n) => ({
    name: `demais${n}.png`,
    mimeType: 'image/png',
    buffer: png(10, 10),
  }));
  await momento.locator('input[type="file"]').setInputFiles(fotosDemais);
  await expect(momento.getByText('Cada registro pode ter até 30 fotos. Escolha no máximo 30.')).toBeVisible();
  await expect(momento.getByRole('button', { name: 'Tirar esta foto' })).toHaveCount(0);
  await momento
    .locator('input[type="file"]')
    .setInputFiles({ name: 'sorriso.png', mimeType: 'image/png', buffer: png(40, 30) });
  await expect(momento.getByRole('button', { name: 'Tirar esta foto' })).toBeVisible();
  await momento.getByRole('button', { name: 'Salvar' }).click();
  await expect(momento).toBeHidden();
  const foto = page.getByRole('button', { name: 'Ver foto' }).locator('img').first();
  await expect(foto).toHaveAttribute('src', /\/casa-api\/v1\/crescimento\/fotos\/[^/]+\/arquivo\?v=MEDIA$/);
  // carregou de verdade (com o srcset, a largura natural depende da variante que o navegador escolheu)
  await expect
    .poll(() => foto.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.currentSrc))
    .toMatch(/arquivo\?v=(MINI|MEDIA)$/);
  const endereco = (await foto.getAttribute('src')) ?? '';
  expect((await request.get(endereco)).status()).toBe(401);
  // o navegador pode escolher a miniatura quando ela basta; no visor, a média entra no lugar da miniatura
  await expect(foto).toHaveAttribute('srcset', /arquivo\?v=MINI 480w, .*arquivo\?v=MEDIA 1600w$/);
  await foto.click();
  const tela = page.getByRole('dialog');
  const noVisor = tela.locator('img:not([aria-hidden])').first();
  await expect(noVisor).toHaveAttribute('src', /arquivo\?v=MEDIA$/);
  // a foto ocupa a área do visor (a miniatura não aparece pequena nem pula de tamanho quando a média chega)
  expect((await noVisor.boundingBox())?.width ?? 0).toBeGreaterThan(200);
  // tocar na foto não fecha; tocar no fundo escuro fora dela fecha
  await noVisor.click();
  await expect(tela).toBeVisible();
  const area = await noVisor.locator('..').boundingBox();
  const img = await noVisor.boundingBox();
  if (!area || !img) throw new Error('visor sem tamanho');
  // a imagem tem a proporção da foto (40x30), sem cobrir o fundo com faixas
  expect(Math.abs(img.width / img.height - 40 / 30)).toBeLessThan(0.05);
  const sobraEmCima = img.y - area.y;
  const sobraAoLado = img.x - area.x;
  expect(Math.max(sobraEmCima, sobraAoLado)).toBeGreaterThan(30);
  const fora =
    sobraEmCima > sobraAoLado
      ? { x: area.x + area.width / 2, y: area.y + sobraEmCima / 2 + 4 }
      : { x: area.x + sobraAoLado / 2 + 4, y: area.y + area.height / 2 };
  await page.mouse.click(fora.x, fora.y);
  await expect(tela).toBeHidden();

  // registro com duas fotos: o visor adianta a vizinha e, ao passar de foto, mostra a da nova (não fica na anterior)
  const medias: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/arquivo?v=MEDIA')) medias.push(r.url());
  });
  await page.getByRole('button', { name: 'Registrar' }).click();
  const passos = page.getByRole('dialog');
  await passos.getByRole('button', { name: 'Momento' }).click();
  await passos.getByLabel('O que aconteceu?').fill('Primeiros passos');
  await passos.locator('input[type="file"]').setInputFiles([
    { name: 'passo-1.png', mimeType: 'image/png', buffer: png(41, 30) },
    { name: 'passo-2.png', mimeType: 'image/png', buffer: png(42, 30) },
  ]);
  await expect(passos.getByRole('button', { name: 'Tirar esta foto' })).toHaveCount(2);
  await passos.getByRole('button', { name: 'Salvar' }).click();
  await expect(passos).toBeHidden();
  await page.locator('button[aria-label="Ver foto"] img:not([srcset])').first().click();
  const visor2 = page.getByRole('dialog');
  const imagem2 = visor2.locator('img:not([aria-hidden])').first();
  const idDaFoto = (src: string | null) => /fotos\/([^/]+)\/arquivo/.exec(src ?? '')?.[1] ?? '';
  await expect(imagem2).toHaveAttribute('src', /arquivo\?v=MEDIA$/);
  const primeira = idDaFoto(await imagem2.getAttribute('src'));
  await expect.poll(() => medias.some((u) => !u.includes(primeira))).toBe(true);
  const segunda = idDaFoto(medias.find((u) => !u.includes(primeira)) ?? null);
  await visor2.getByRole('button', { name: 'Próxima foto' }).click();
  await expect(imagem2).toHaveAttribute('src', new RegExp(`fotos/${segunda}/arquivo\\?v=MEDIA$`));
  await expect(visor2.getByText('2 de 2')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(imagem2).toHaveAttribute('src', new RegExp(`fotos/${primeira}/arquivo\\?v=MEDIA$`));
  await expect(visor2.getByText('1 de 2')).toBeVisible();
  await visor2.getByRole('button', { name: 'Fechar' }).click();
  await expect(visor2).toBeHidden();

  // álbum: foto no Nascimento vira capa do carrossel do Início, com srcset (miniatura 480w e média 1600w)
  await page.getByRole('tab', { name: 'Álbum' }).click();
  await page.getByRole('button', { name: /^Nascimento:/ }).click();
  const album = page.getByRole('dialog', { name: 'Nascimento' });
  await album
    .locator('input[type="file"]')
    .setInputFiles({ name: 'nascimento.png', mimeType: 'image/png', buffer: png(43, 30) });
  await expect(album.getByRole('button', { name: 'Tirar esta foto' })).toBeVisible();
  await album.getByRole('button', { name: 'Guardar' }).click();
  await expect(album).toBeHidden();
  await page.getByRole('tab', { name: 'Início' }).click();
  const capa = page.locator('img[srcset*="v=MINI 480w"]').first();
  await expect(capa).toHaveAttribute('srcset', /arquivo\?v=MINI 480w, .*arquivo\?v=MEDIA 1600w$/);
  await expect.poll(() => capa.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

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
