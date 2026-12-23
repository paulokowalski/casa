import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarNoInicio, unico } from './apoio';
import {
  carro,
  cuidado,
  daquiA,
  emBR,
  responderCarros,
  type CuidadoFalso,
  type QuilometragemFalsa,
} from './carrosFalsos';
import { criarCarro } from './contasDeTeste';

const NOME = 'Carro A';
const KM_FALSA: QuilometragemFalsa = { id: 'km-1', km: 45000, data: '2026-11-02', kmPorMes: 1200 };

const umAnoDepois = (iso: string) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4)}`;

const cuidadosDe = (page: Page, nome = NOME) => page.getByRole('region', { name: `Cuidados de ${nome}` });
const quilometragemDe = (page: Page, nome = NOME) => page.getByRole('region', { name: `Quilometragem de ${nome}` });
const linha = (page: Page, titulo: string, nome = NOME) =>
  cuidadosDe(page, nome).getByRole('listitem').filter({ hasText: titulo });

async function escolherAcao(page: Page, titulo: string, acao: 'Alterar' | 'Excluir') {
  await page.getByRole('button', { name: `Ações de ${titulo}`, exact: true }).click();
  await page.getByRole('menuitem', { name: acao }).click();
}

async function abrirCarro(
  page: Page,
  cuidados: CuidadoFalso[],
  quilometragem: QuilometragemFalsa | null = null,
): Promise<void> {
  await entrar(page);
  await responderCarros(page, [carro(NOME, [[0, 47000]], { cuidados, quilometragem })]);
  await page.goto('/carros');
  await expect(cuidadosDe(page)).toBeVisible();
}

async function comCarroDeVerdade(page: Page, usar: (nome: string) => Promise<void>) {
  await entrar(page);
  const nome = `Carro E2E ${unico()}`;
  const apagar = await criarCarro(page, nome);
  try {
    await page.goto('/carros');
    await usar(nome);
  } finally {
    await apagar();
  }
}

const falhar = (page: Page, caminho: RegExp, mensagem: string) =>
  page.route(caminho, (rota) => rota.fulfill({ status: 400, json: { mensagem } }));

test('adiciona, altera, marca como feito e exclui um cuidado', async ({ page }) => {
  await comCarroDeVerdade(page, async (nome) => {
    const cuidados = cuidadosDe(page, nome);
    await expect(cuidados).toContainText('Cadastre o IPVA, o licenciamento, o seguro ou a revisão');

    const vencimento = daquiA(200);
    await cuidados.getByRole('button', { name: 'Adicionar' }).click();
    const novo = page.getByRole('dialog', { name: 'Novo cuidado' });
    await expect(novo.getByRole('button', { name: 'Adicionar' })).toBeDisabled();
    await novo.getByLabel('Próxima data').fill(vencimento);
    await novo.getByRole('button', { name: 'Adicionar' }).click();
    await expect(novo).toBeHidden();
    await expect(page.getByText('Cuidado adicionado.')).toBeVisible();
    await expect(linha(page, 'IPVA', nome)).toContainText(emBR(vencimento));

    await escolherAcao(page, 'IPVA', 'Alterar');
    const alterar = page.getByRole('dialog', { name: 'Alterar cuidado' });
    await expect(alterar.getByLabel('Próxima data')).toHaveValue(vencimento);
    await alterar.getByLabel('Nome (opcional)').fill('IPVA cota única');
    await alterar.getByRole('button', { name: 'Salvar' }).click();
    await expect(alterar).toBeHidden();
    await expect(page.getByText('Cuidado salvo.')).toBeVisible();
    await expect(linha(page, 'IPVA cota única', nome)).toBeVisible();

    await page.getByRole('button', { name: 'Marcar IPVA cota única como feito' }).click();
    const feito = page.getByRole('dialog', { name: 'IPVA cota única: feito' });
    await expect(feito.getByLabel('Próxima data')).toHaveValue(umAnoDepois(vencimento));
    await expect(feito.getByLabel('Próxima quilometragem')).toHaveCount(0);
    await feito.getByRole('button', { name: 'Marcar como feito' }).click();
    await expect(feito).toBeHidden();
    await expect(page.getByText('IPVA cota única marcado como feito.')).toBeVisible();
    await expect(linha(page, 'IPVA cota única', nome)).toContainText(
      `${emBR(umAnoDepois(vencimento))} · feito em ${emBR(daquiA(0))}`,
    );

    await escolherAcao(page, 'IPVA cota única', 'Excluir');
    const excluir = page.getByRole('dialog', { name: 'Excluir cuidado' });
    await expect(excluir).toContainText('IPVA cota única');
    await excluir.getByRole('button', { name: 'Excluir' }).click();
    await expect(excluir).toBeHidden();
    await expect(page.getByText('IPVA cota única excluído.')).toBeVisible();
    await expect(cuidados).toContainText('Cadastre o IPVA');
  });
});

test('registra a quilometragem, recusa a menor e apagar a última volta para a anterior', async ({ page }) => {
  await comCarroDeVerdade(page, async (nome) => {
    const quilometragem = quilometragemDe(page, nome);
    await expect(quilometragem).toContainText('Quilometragem não informada');

    const dialogo = page.getByRole('dialog', { name: 'Atualizar quilometragem' });
    const registrar = dialogo.getByRole('button', { name: 'Registrar' });
    await quilometragem.getByRole('button', { name: 'Atualizar km' }).click();
    await expect(registrar).toBeDisabled();
    await expect(dialogo.getByRole('button', { name: /Apagar a última/ })).toHaveCount(0);
    await dialogo.getByLabel('Quilometragem de hoje').fill('45000');
    await registrar.click();
    await expect(dialogo).toBeHidden();
    await expect(page.getByText('Quilometragem registrada.')).toBeVisible();
    await expect(quilometragem).toContainText(`45.000 km · em ${emBR(daquiA(0))}`);

    await quilometragem.getByRole('button', { name: 'Atualizar km' }).click();
    await expect(dialogo).toContainText('A última é 45.000 km.');
    await dialogo.getByLabel('Quilometragem de hoje').fill('44999');
    await expect(dialogo).toContainText('Menor que a última (45.000 km)');
    await expect(registrar).toBeDisabled();
    await dialogo.getByLabel('Quilometragem de hoje').fill('45500');
    await registrar.click();
    await expect(quilometragem).toContainText('45.500 km');

    await quilometragem.getByRole('button', { name: 'Atualizar km' }).click();
    await dialogo.getByRole('button', { name: 'Apagar a última (45.500 km)' }).click();
    const apagar = page.getByRole('dialog', { name: 'Apagar quilometragem' });
    await expect(apagar).toContainText('45.500 km');
    await apagar.getByRole('button', { name: 'Apagar' }).click();
    await expect(apagar).toBeHidden();
    await expect(page.getByText('Quilometragem apagada.')).toBeVisible();
    await expect(quilometragem).toContainText('45.000 km');
  });
});

test('a revisão vence também pela quilometragem e pode ficar sem próxima vez', async ({ page }) => {
  await comCarroDeVerdade(page, async (nome) => {
    await cuidadosDe(page, nome).getByRole('button', { name: 'Adicionar' }).click();
    const novo = page.getByRole('dialog', { name: 'Novo cuidado' });
    await expect(novo.getByLabel('Próxima quilometragem')).toHaveCount(0);
    await novo.getByRole('combobox', { name: 'Tipo' }).click();
    await page.getByRole('option', { name: 'Revisão' }).click();
    await novo.getByLabel('Próxima quilometragem').fill('60000');
    await novo.getByRole('button', { name: 'Adicionar' }).click();
    await expect(novo).toBeHidden();
    await expect(linha(page, 'Revisão', nome)).toContainText('60.000 km');

    await page.getByRole('button', { name: 'Marcar Revisão como feito' }).click();
    const feito = page.getByRole('dialog', { name: 'Revisão: feito' });
    await expect(feito.getByLabel('Próxima quilometragem')).toHaveValue('');
    await feito.getByLabel('Próxima data').fill('');
    await feito.getByRole('button', { name: 'Marcar como feito' }).click();
    await expect(feito).toBeHidden();
    await expect(linha(page, 'Revisão', nome)).toContainText(`sem próxima data · feito em ${emBR(daquiA(0))}`);
  });
});

test('o cuidado do tipo Outro só é adicionado com nome', async ({ page }) => {
  await abrirCarro(page, []);
  await cuidadosDe(page).getByRole('button', { name: 'Adicionar' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo cuidado' });
  await novo.getByRole('combobox', { name: 'Tipo' }).click();
  await page.getByRole('option', { name: 'Outro' }).click();
  await novo.getByLabel('Próxima data').fill(daquiA(90));
  const adicionar = novo.getByRole('button', { name: 'Adicionar' });
  await expect(adicionar).toBeDisabled();
  await novo.getByLabel('Nome', { exact: true }).fill('Extintor');
  await expect(adicionar).toBeEnabled();
});

test('a lista destaca o vencido e o que vence logo', async ({ page }) => {
  await abrirCarro(
    page,
    [
      cuidado('Seguro', { tipo: 'SEGURO', proximaData: daquiA(-3), situacao: 'VENCIDO' }),
      cuidado('Revisão', { tipo: 'REVISAO', proximaKm: 45000, situacao: 'VENCIDO' }),
      cuidado('IPVA', { proximaData: daquiA(5), situacao: 'PROXIMO' }),
      cuidado('Licenciamento', { tipo: 'LICENCIAMENTO', proximaData: daquiA(120) }),
      cuidado('Extintor', { tipo: 'OUTRO', situacao: 'SEM_PROXIMA' }),
    ],
    KM_FALSA,
  );

  await expect(quilometragemDe(page)).toContainText('45.000 km · em 02/11/2026 · 1.200 km/mês');
  await expect(linha(page, 'Seguro')).toContainText('Vencido');
  await expect(linha(page, 'Seguro')).toContainText('venceu há 3 dias');
  await expect(linha(page, 'Revisão')).toContainText('passou dos 45.000 km');
  await expect(linha(page, 'IPVA')).toContainText('Vence logo');
  await expect(linha(page, 'IPVA')).toContainText('vence em 5 dias');
  for (const titulo of ['Licenciamento', 'Extintor']) {
    await expect(linha(page, titulo)).toBeVisible();
    await expect(linha(page, titulo)).not.toContainText(/Vencido|Vence logo/);
  }
});

test('a revisão perto pela quilometragem diz quanto falta, na tela e no sino', async ({ page }) => {
  await abrirCarro(page, [cuidado('Revisão', { tipo: 'REVISAO', proximaKm: 45800, situacao: 'PROXIMO' })], KM_FALSA);
  await expect(linha(page, 'Revisão')).toContainText('faltam 800 km para os 45.800 km');
  await page.getByRole('button', { name: /^Alertas/ }).click();
  await expect(
    page.getByRole('dialog', { name: 'Alertas' }).getByRole('button', { name: /Revisão · Carro A/ }),
  ).toContainText('Faltam 800 km para os 45.800 km.');
});

test('alterar um cuidado sem próxima vez diz o que falta para salvar', async ({ page }) => {
  await abrirCarro(page, [
    cuidado('Seguro', { tipo: 'SEGURO', feitoEm: daquiA(-10), situacao: 'SEM_PROXIMA' }),
    cuidado('Revisão', { tipo: 'REVISAO', feitoEm: daquiA(-10), situacao: 'SEM_PROXIMA' }),
  ]);
  const alterar = page.getByRole('dialog', { name: 'Alterar cuidado' });
  const salvar = alterar.getByRole('button', { name: 'Salvar' });

  await escolherAcao(page, 'Seguro', 'Alterar');
  await expect(alterar.getByText('Informe a próxima data', { exact: true })).toBeVisible();
  await expect(salvar).toBeDisabled();
  await alterar.getByLabel('Próxima data').fill(daquiA(300));
  await expect(alterar.getByText('Informe a próxima data')).toHaveCount(0);
  await expect(salvar).toBeEnabled();
  await alterar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(alterar).toBeHidden();

  await escolherAcao(page, 'Revisão', 'Alterar');
  await expect(alterar.getByText('Informe a próxima data ou a próxima quilometragem')).toBeVisible();
  await alterar.getByLabel('Próxima quilometragem').fill('60000');
  await expect(alterar.getByText('Informe a próxima data')).toHaveCount(0);
  await expect(salvar).toBeEnabled();
});

test('com a API sem cuidados nem quilometragem, o sistema abre e o carro aparece sem eles', async ({ page }) => {
  const { cuidados: _cuidados, quilometragem: _quilometragem, ...antigo } = carro(NOME, [[0, 47000]]);
  await page.route(/\/v1\/veiculos$/, (rota) => rota.fulfill({ json: [antigo] }));
  await entrarNoInicio(page);
  await expect(page.getByLabel('Indicadores')).toContainText(/R\$\s47\.000/);
  await page.goto('/carros');
  await expect(cuidadosDe(page)).toContainText('Cadastre o IPVA');
  await expect(quilometragemDe(page)).toContainText('Quilometragem não informada');
});

test('a quilometragem antiga sem data é mostrada assim', async ({ page }) => {
  await abrirCarro(page, [], { ...KM_FALSA, data: null, kmPorMes: null });
  await expect(quilometragemDe(page)).toContainText('45.000 km · data não informada');
});

test('ao marcar como feito, a próxima vez precisa ser depois de hoje e acima da quilometragem atual', async ({
  page,
}) => {
  await abrirCarro(page, [cuidado('Revisão', { tipo: 'REVISAO', proximaKm: 45000, situacao: 'VENCIDO' })], KM_FALSA);
  await page.getByRole('button', { name: 'Marcar Revisão como feito' }).click();
  const feito = page.getByRole('dialog', { name: 'Revisão: feito' });
  const confirmar = feito.getByRole('button', { name: 'Marcar como feito' });
  await feito.getByLabel('Próxima data').fill(daquiA(0));
  await expect(feito).toContainText('Precisa ser depois de hoje');
  await expect(confirmar).toBeDisabled();
  await feito.getByLabel('Próxima data').fill(daquiA(1));
  await expect(confirmar).toBeEnabled();
  await feito.getByLabel('Próxima quilometragem').fill('45000');
  await expect(feito).toContainText('Maior que a atual (45.000 km)');
  await expect(confirmar).toBeDisabled();
});

test('se a API recusa, o diálogo do cuidado fica aberto com o motivo', async ({ page }) => {
  await abrirCarro(page, [cuidado('IPVA', { proximaData: daquiA(5), situacao: 'PROXIMO' })]);
  await falhar(page, /\/v1\/veiculos\/[^/]+\/cuidados/, 'Recusado no teste');

  await cuidadosDe(page).getByRole('button', { name: 'Adicionar' }).click();
  const novo = page.getByRole('dialog', { name: 'Novo cuidado' });
  await novo.getByLabel('Próxima data').fill(daquiA(90));
  await novo.getByRole('button', { name: 'Adicionar' }).click();
  await expect(novo.getByText('Recusado no teste')).toBeVisible();
  await novo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(novo).toBeHidden();

  await escolherAcao(page, 'IPVA', 'Alterar');
  const alterar = page.getByRole('dialog', { name: 'Alterar cuidado' });
  await alterar.getByRole('button', { name: 'Salvar' }).click();
  await expect(alterar.getByText('Recusado no teste')).toBeVisible();
  await alterar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(alterar).toBeHidden();

  await page.getByRole('button', { name: 'Marcar IPVA como feito' }).click();
  const feito = page.getByRole('dialog', { name: 'IPVA: feito' });
  await feito.getByRole('button', { name: 'Marcar como feito' }).click();
  await expect(feito.getByText('Recusado no teste')).toBeVisible();
  await feito.getByRole('button', { name: 'Cancelar' }).click();
  await expect(feito).toBeHidden();

  await escolherAcao(page, 'IPVA', 'Excluir');
  const excluir = page.getByRole('dialog', { name: 'Excluir cuidado' });
  await excluir.getByRole('button', { name: 'Excluir' }).click();
  await expect(excluir.getByText('Recusado no teste')).toBeVisible();
  await excluir.getByRole('button', { name: 'Cancelar' }).click();
  await expect(linha(page, 'IPVA')).toBeVisible();
});

test('se a API recusa a quilometragem, os diálogos ficam abertos com o motivo', async ({ page }) => {
  await abrirCarro(page, [], KM_FALSA);
  await falhar(page, /\/v1\/veiculos\/[^/]+\/quilometragens/, 'Recusado no teste');

  await quilometragemDe(page).getByRole('button', { name: 'Atualizar km' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Atualizar quilometragem' });
  await dialogo.getByLabel('Quilometragem de hoje').fill('46000');
  await dialogo.getByRole('button', { name: 'Registrar' }).click();
  await expect(dialogo.getByText('Recusado no teste')).toBeVisible();

  await dialogo.getByRole('button', { name: 'Apagar a última (45.000 km)' }).click();
  const apagar = page.getByRole('dialog', { name: 'Apagar quilometragem' });
  await apagar.getByRole('button', { name: 'Apagar' }).click();
  await expect(apagar.getByText('Recusado no teste')).toBeVisible();
  await apagar.getByRole('button', { name: 'Cancelar' }).click();
  await expect(quilometragemDe(page)).toContainText('45.000 km');
});

test('o sino avisa do cuidado vencido e do que vence logo, e para depois de marcar como feito', async ({ page }) => {
  let doCarro = [
    cuidado('Seguro', { tipo: 'SEGURO', proximaData: daquiA(-3), situacao: 'VENCIDO' }),
    cuidado('IPVA', { proximaData: daquiA(5), situacao: 'PROXIMO' }),
  ];
  await page.route(/\/v1\/veiculos$/, (rota) =>
    rota.fulfill({ json: [carro(NOME, [[0, 47000]], { cuidados: doCarro })] }),
  );
  await page.route(/\/cuidados\/[^/]+\/feito$/, (rota) => {
    doCarro = [cuidado('Seguro', { tipo: 'SEGURO', proximaData: daquiA(362), feitoEm: daquiA(0) }), doCarro[1]];
    return rota.fulfill({ status: 204 });
  });
  await entrarNoInicio(page);

  const sino = page.getByRole('button', { name: /^Alertas/ });
  const painel = page.getByRole('dialog', { name: 'Alertas' });
  await sino.click();
  const vencido = painel
    .getByRole('list', { name: 'Lista de alertas' })
    .getByRole('button', { name: /Seguro · Carro A/ });
  const proximo = painel.getByRole('list', { name: 'Outros avisos' }).getByRole('button', { name: /IPVA · Carro A/ });
  await expect(vencido).toContainText('Venceu há 3 dias');
  await expect(proximo).toContainText('Vence em 5 dias');
  await vencido.click();
  await expect(page).toHaveURL(/\/carros/);

  await page.getByRole('button', { name: 'Marcar Seguro como feito' }).click();
  const feito = page.getByRole('dialog', { name: 'Seguro: feito' });
  await feito.getByRole('button', { name: 'Marcar como feito' }).click();
  await expect(feito).toBeHidden();
  await expect(linha(page, 'Seguro')).not.toContainText('Vencido');
  await sino.click();
  await expect(proximo).toBeVisible();
  await expect(painel.getByText('Seguro · Carro A')).toHaveCount(0);
});

test('o cuidado do carro aparece na Agenda no dia em que vence', async ({ page }) => {
  await comCarroDeVerdade(page, async (nome) => {
    await cuidadosDe(page, nome).getByRole('button', { name: 'Adicionar' }).click();
    const novo = page.getByRole('dialog', { name: 'Novo cuidado' });
    await novo.getByLabel('Próxima data').fill(daquiA(60));
    await novo.getByRole('button', { name: 'Adicionar' }).click();
    await expect(novo).toBeHidden();

    await page.goto('/agenda?visao=programacao');
    await page.getByRole('button', { name: 'Próximo' }).click();
    await page.getByRole('button', { name: 'Próximo' }).click();
    await page.getByRole('button', { name: new RegExp(`IPVA · ${nome}`) }).click();
    const detalhes = page.getByRole('dialog', { name: new RegExp(`IPVA · ${nome}`) });
    await expect(detalhes).toContainText('Cuidado do carro');
    await expect(detalhes.getByRole('button', { name: /^Editar/ })).toHaveCount(0);
  });
});

test('no celular, tudo o que se toca nos cuidados tem pelo menos 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'só no celular');
  await abrirCarro(page, [cuidado('IPVA', { proximaData: daquiA(5), situacao: 'PROXIMO' })], KM_FALSA);
  const botoes = [
    ...(await cuidadosDe(page).getByRole('button').all()),
    ...(await quilometragemDe(page).getByRole('button').all()),
  ];
  expect(botoes).toHaveLength(4);
  for (const botao of botoes) expect((await botao.boundingBox())!.height).toBeGreaterThanOrEqual(43.5);
});
