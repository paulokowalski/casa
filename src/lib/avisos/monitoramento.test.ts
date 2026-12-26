import { describe, expect, it } from 'vitest';
import type { AlertaPassagem, Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import { formatCurrency, formatCurrencyCurto } from '../../utils/format';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { ofertaDePreco, produtoMonitorado, resumoDePreco } from '../../test/fabricas';
import type { AlertaPreco, PainelPrecos } from '../../types/precos';
import { avisosPassagens, avisosPrecos } from './monitoramento';

const INSTANTE = Date.parse('2026-12-22T12:00:00Z');

const rota = (campos: Partial<RotaPassagem> = {}) =>
  ({
    id: 1,
    nome: 'Férias teste',
    ativa: true,
    vencida: false,
    precoAlvo: null,
    quedaPct: 25,
    ...campos,
  }) as RotaPassagem;

const serie = (preco: number, campos: Partial<SeriePreco> = {}) =>
  ({
    rota: 'Férias teste',
    origem: 'AAA',
    destino: 'BBB',
    ida: '2027-03-10',
    volta: null,
    media: 1000,
    recente: true,
    ultimo: { em: '2026-12-22T08:00:00Z', preco, cias: '', escalas: 0 },
    ...campos,
  }) as SeriePreco;

const alerta = (campos: Partial<AlertaPassagem> = {}): AlertaPassagem => ({
  rota: 'Férias teste',
  origem: 'AAA',
  destino: 'BBB',
  ida: '2027-03-10',
  volta: '2027-03-17',
  preco: 900,
  em: '2026-12-22T08:00:00Z',
  precoAgora: 850,
  ...campos,
});

const painel = (campos: Partial<Passagens>) =>
  ({
    desatualizado: false,
    semPrecoDesde: null,
    alertas: [],
    rotas: [rota()],
    historico: [],
    ...campos,
  }) as unknown as Passagens;

const avisos = (campos: Partial<Passagens>) => avisosPassagens(painel(campos), INSTANTE);
const titulos = (campos: Partial<Passagens>) => avisos(campos).map((a) => a.titulo.replace(/\s/g, ' '));

describe('avisosPassagens: preço bom', () => {
  it('usa a queda pedida na rota, e não 10% fixos', () => {
    expect(titulos({ historico: [serie(880)] })).toEqual([]);
    expect(titulos({ historico: [serie(750)] })).toEqual(['AAA → BBB 25% abaixo do normal']);
  });

  it('avisa no preço-alvo mesmo sem média', () => {
    expect(titulos({ rotas: [rota({ precoAlvo: 900 })], historico: [serie(900, { media: null })] })).toEqual([
      'AAA → BBB no preço-alvo: R$ 900',
    ]);
  });

  it('rota pausada, vencida ou apagada não avisa', () => {
    const historico = [serie(500)];
    expect(titulos({ rotas: [rota({ ativa: false })], historico, alertas: [alerta()] })).toEqual([]);
    expect(titulos({ rotas: [rota({ vencida: true })], historico, alertas: [alerta()] })).toEqual([]);
    expect(titulos({ rotas: [], historico, alertas: [alerta()] })).toEqual([]);
  });

  it('tocar abre a tela na rota', () => {
    expect(avisos({ rotas: [rota({ id: 42 })], historico: [serie(700)] })[0].link).toBe('/passagens?rota=42');
    expect(avisos({ rotas: [rota({ id: 42 })], alertas: [alerta()] })[0].link).toBe('/passagens?rota=42');
  });
});

describe('avisosPassagens: alerta do robô', () => {
  it('mostra o preço de agora, e não o do alerta', () => {
    const [aviso] = avisos({ alertas: [alerta()] });
    expect(aviso.titulo).toMatch(/^Passagem AAA → BBB por R\$\s850$/);
    expect(aviso.texto).toBe('Férias teste: ida 10/03, volta 17/03. O robô avisou que o preço está bom.');
  });

  it('alerta que não vale mais ou com mais de 48 h não aparece', () => {
    expect(titulos({ alertas: [alerta({ precoAgora: null })] })).toEqual([]);
    expect(titulos({ alertas: [alerta({ em: '2026-12-20T12:00:00Z' })] })).toHaveLength(1);
    expect(titulos({ alertas: [alerta({ em: '2026-12-20T11:59:00Z' })] })).toEqual([]);
  });

  it('um aviso por rota, com a oferta mais barata, sem esconder as outras rotas', () => {
    const rotas = [rota(), rota({ id: 2, nome: 'Outra' }), rota({ id: 3, nome: 'Terceira' })];
    expect(
      titulos({
        rotas,
        alertas: [alerta(), alerta({ destino: 'CCC', precoAgora: 700 }), alerta({ rota: 'Outra', precoAgora: 600 })],
        historico: [serie(700), serie(500, { rota: 'Terceira', destino: 'DDD' })],
      }),
    ).toEqual(['Passagem AAA → CCC por R$ 700', 'Passagem AAA → BBB por R$ 600', 'AAA → DDD 50% abaixo do normal']);
  });
});

describe('avisosPassagens: robô', () => {
  it('parado e sem preços novos são urgentes e dizem coisas diferentes', () => {
    const [parado] = avisos({ desatualizado: true, geradoEm: '2026-12-20T12:00:00Z', intervaloHoras: 6 });
    expect(parado).toMatchObject({ titulo: 'Robô de passagens parado', prioridade: PRIORIDADE.urgente });
    const [semPreco] = avisos({ semPrecoDesde: '2026-12-20T12:00:00Z' });
    expect(semPreco).toMatchObject({
      titulo: 'Robô de passagens sem preços novos',
      prioridade: PRIORIDADE.urgente,
      link: '/passagens',
    });
    expect(semPreco.texto).toMatch(/^O robô está rodando, mas não acha preços desde 20\/12/);
  });

  it('sem leitura não avisa nada', () => {
    expect(avisosPassagens(null, INSTANTE)).toEqual([]);
  });
});

const alertaDePreco = (campos: Partial<AlertaPreco> = {}): AlertaPreco => ({
  produtoId: 3,
  produto: 'Console',
  preco: 950,
  loja: 'Loja do alerta',
  url: null,
  motivos: '12% abaixo da média',
  em: '2026-12-21T12:00:00Z',
  ...campos,
});

const painelDePrecos = (campos: Partial<PainelPrecos> = {}): PainelPrecos => ({
  geradoEm: '2026-12-22T11:00:00Z',
  intervaloHoras: 3,
  desatualizado: false,
  dias: 30,
  agrupamento: 'busca',
  minimoDaMedia: 8,
  produtos: [produtoMonitorado()],
  alertas: [],
  ...campos,
});

const avisosDe = (campos: Partial<PainelPrecos>) => avisosPrecos(painelDePrecos(campos), INSTANTE);

describe('avisosPrecos', () => {
  it('sem painel ou sem nada a dizer não avisa', () => {
    expect(avisosPrecos(null, INSTANTE)).toEqual([]);
    expect(avisosDe({})).toEqual([]);
  });

  it('produto no alvo abre a tela no cartão dele', () => {
    expect(avisosDe({ produtos: [produtoMonitorado({ precoAlvo: 900 })] })).toEqual([
      {
        id: 'precos-alvo-3',
        tom: 'bom',
        prioridade: PRIORIDADE.oportunidade,
        link: '/precos?produto=3',
        titulo: `Console no preço-alvo: ${formatCurrencyCurto(900)}`,
        texto: `Loja A; o alvo é ${formatCurrencyCurto(900)}.`,
      },
    ]);
  });

  it('alerta recente mostra o preço e a loja de agora, não os do alerta', () => {
    expect(avisosDe({ alertas: [alertaDePreco()] })).toEqual([
      {
        id: 'precos-alerta-3',
        tom: 'bom',
        prioridade: PRIORIDADE.oportunidade,
        link: '/precos?produto=3',
        titulo: `Console por ${formatCurrencyCurto(900)}`,
        texto: 'Loja A: 12% abaixo da média.',
      },
    ]);
  });

  it('alerta vale enquanto o preço de agora for igual ou menor que o avisado', () => {
    expect(avisosDe({ alertas: [alertaDePreco({ preco: 900 })] })).toHaveLength(1);
    expect(avisosDe({ alertas: [alertaDePreco({ preco: 899.99 })] })).toEqual([]);
  });

  it('alerta de mais de 48 h não aparece', () => {
    expect(avisosDe({ alertas: [alertaDePreco({ em: '2026-12-20T12:00:00Z' })] })).toHaveLength(1);
    expect(avisosDe({ alertas: [alertaDePreco({ em: '2026-12-20T11:59:00Z' })] })).toEqual([]);
  });

  it('sem preço recente ou pausado, nem o alvo nem o alerta aparecem', () => {
    const alertas = [alertaDePreco()];
    const antigo = produtoMonitorado({ precoAlvo: 900, resumo: resumoDePreco({ recente: false }) });
    expect(avisosDe({ produtos: [antigo], alertas })).toEqual([]);
    expect(avisosDe({ produtos: [produtoMonitorado({ precoAlvo: 900, ativo: false })], alertas })).toEqual([]);
    expect(avisosDe({ produtos: [produtoMonitorado({ resumo: null })], alertas })).toEqual([]);
  });

  it('um aviso por produto: o alvo vence o alerta e dois alertas viram um', () => {
    const alertas = [alertaDePreco(), alertaDePreco({ preco: 960 }), alertaDePreco({ produtoId: 4 })];
    const produtos = [produtoMonitorado({ precoAlvo: 900 }), produtoMonitorado({ id: 4, nome: 'Outro' })];
    expect(avisosDe({ produtos, alertas }).map((a) => a.id)).toEqual(['precos-alvo-3', 'precos-alerta-4']);
    expect(avisosDe({ alertas }).map((a) => a.id)).toEqual(['precos-alerta-3']);
  });

  it('produto comprado e vigiado só avisa se ficar mais barato que o pago', () => {
    const vigiado = (valorPago: number) =>
      produtoMonitorado({ precoAlvo: 900, vigia: { valorPago, ate: '2026-12-31' } });
    const alertas = [alertaDePreco()];
    expect(avisosDe({ produtos: [vigiado(900)], alertas })).toEqual([]);
    expect(avisosDe({ produtos: [vigiado(900.5)], alertas })).toEqual([
      {
        id: 'precos-vigia-3',
        tom: 'bom',
        prioridade: PRIORIDADE.oportunidade,
        link: '/precos?produto=3',
        titulo: `Console mais barato que o pago: ${formatCurrency(900, true)}`,
        texto: `Loja A; foi comprado por ${formatCurrency(900.5)}. A vigia vai até 31/12.`,
      },
    ]);
  });

  it('loja desconhecida mostra a fonte', () => {
    const resumo = resumoDePreco({ ultimo: ofertaDePreco({ loja: null }) });
    expect(avisosDe({ produtos: [produtoMonitorado({ resumo })], alertas: [alertaDePreco()] })[0].texto).toBe(
      'Buscapé: 12% abaixo da média.',
    );
  });

  it('robô parado só avisa se houver produto ativo', () => {
    expect(avisosDe({ desatualizado: true, geradoEm: null })).toMatchObject([
      { id: 'precos-parado', link: '/precos', texto: 'Ele ainda não rodou nenhuma vez.' },
    ]);
    expect(avisosDe({ desatualizado: true })[0].texto).toMatch(/^Última busca 22\/12\/2026/);
    expect(avisosDe({ desatualizado: true, produtos: [produtoMonitorado({ ativo: false })] })).toEqual([]);
  });
});
