import { describe, expect, it } from 'vitest';
import type { Passagens, RotaPassagem, SeriePreco } from '../../types/passagens';
import { avisosPassagens } from './monitoramento';

const INSTANTE = Date.parse('2026-12-22T12:00:00Z');

const rota = (campos: Partial<RotaPassagem> = {}) =>
  ({ id: 1, nome: 'Férias teste', ativa: true, precoAlvo: null, quedaPct: 25, ...campos }) as RotaPassagem;

const serie = (preco: number, campos: Partial<SeriePreco> = {}) =>
  ({
    rota: 'Férias teste',
    origem: 'AAA',
    destino: 'BBB',
    ida: '2027-03-10',
    volta: null,
    media: 1000,
    buscas: 5,
    ultimo: { em: '2026-12-22T08:00:00Z', preco, cias: '', escalas: 0 },
    ...campos,
  }) as SeriePreco;

const painel = (rotas: RotaPassagem[], historico: SeriePreco[]) =>
  ({ desatualizado: false, alertas: [], rotas, historico }) as unknown as Passagens;

const titulos = (rotas: RotaPassagem[], historico: SeriePreco[]) =>
  avisosPassagens(painel(rotas, historico), INSTANTE).map((a) => a.titulo);

describe('avisosPassagens', () => {
  it('usa a queda pedida na rota, e não 10% fixos', () => {
    expect(titulos([rota()], [serie(880)])).toEqual([]);
    expect(titulos([rota()], [serie(750)])).toEqual(['AAA → BBB 25% abaixo do normal']);
  });

  it('avisa no preço-alvo mesmo com poucas buscas', () => {
    const [titulo] = titulos([rota({ precoAlvo: 900 })], [serie(900, { buscas: 1 })]);
    expect(titulo).toMatch(/^AAA → BBB no preço-alvo: /);
  });

  it('com menos de 5 buscas a média ainda não vale', () => {
    expect(titulos([rota()], [serie(500, { buscas: 4 })])).toEqual([]);
  });

  it('rota pausada ou apagada não avisa', () => {
    expect(titulos([rota({ ativa: false, precoAlvo: 900 })], [serie(500)])).toEqual([]);
    expect(titulos([], [serie(500)])).toEqual([]);
  });

  it('cada rota ativa com preço bom tem o seu aviso', () => {
    const rotas = [rota(), rota({ id: 2, nome: 'Outra' })];
    expect(titulos(rotas, [serie(700), serie(600, { rota: 'Outra', destino: 'CCC' })])).toHaveLength(2);
  });
});
