import { describe, expect, it } from 'vitest';
import type { AlertaPassagem, Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { avisosPassagens } from './monitoramento';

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
