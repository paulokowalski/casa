import { describe, expect, it } from 'vitest';
import {
  estaMonitorada,
  maisBaratos,
  melhorPrecoDeAgora,
  mensagemSemPrecoNovo,
  seriesDaRota,
  situacaoDaRota,
} from './passagens';
import { formatDateTimeBR } from '../utils/format';
import type { SeriePreco } from '../types/passagens';

const serie = (destino: string, preco: number, campos: Partial<SeriePreco> = {}) =>
  ({
    rota: 'Rota teste',
    origem: 'AAA',
    destino,
    media: 1000,
    recente: true,
    ultimo: { em: '2026-12-22T08:00:00Z', preco, cias: '', escalas: 0 },
    ...campos,
  }) as SeriePreco;

const destinos = (series: SeriePreco[]) => series.map((s) => s.destino);

describe('estaMonitorada', () => {
  it('só a rota ativa com data futura', () => {
    expect(estaMonitorada({ ativa: true, vencida: false })).toBe(true);
    expect(estaMonitorada({ ativa: false, vencida: false })).toBe(false);
    expect(estaMonitorada({ ativa: true, vencida: true })).toBe(false);
  });
});

describe('seriesDaRota', () => {
  it('fica só com os trechos da rota pelo nome', () => {
    const historico = [serie('BBB', 1), serie('CCC', 1, { rota: 'Outra' })];
    expect(destinos(seriesDaRota(historico, { nome: 'Rota teste' }))).toEqual(['BBB']);
    expect(seriesDaRota(undefined, { nome: 'Rota teste' })).toEqual([]);
  });
});

describe('maisBaratos', () => {
  it('ordena pelo preço, com os antigos no fim, sem mexer na lista original', () => {
    const lista = [
      serie('ANT', 100, { recente: false }),
      serie('CAR', 900),
      serie('BAR', 500),
      serie('VEL', 90, { recente: false }),
    ];
    expect(destinos(maisBaratos(lista))).toEqual(['BAR', 'CAR', 'VEL', 'ANT']);
    expect(destinos(lista)).toEqual(['ANT', 'CAR', 'BAR', 'VEL']);
  });
});

describe('melhorPrecoDeAgora', () => {
  it('ignora o preço antigo, mesmo menor', () => {
    expect(melhorPrecoDeAgora([serie('ANT', 100, { recente: false }), serie('BBB', 500)])?.destino).toBe('BBB');
    expect(melhorPrecoDeAgora([serie('ANT', 100, { recente: false })])).toBeNull();
    expect(melhorPrecoDeAgora([])).toBeNull();
  });
});

describe('situacaoDaRota', () => {
  const rota = { precoAlvo: null, quedaPct: 25 };

  it('no alvo, inclusive no valor exato, com o trecho mais barato e mesmo sem média', () => {
    const series = [serie('BBB', 950), serie('CCC', 900, { media: null })];
    expect(situacaoDaRota({ ...rota, precoAlvo: 900 }, series)).toEqual({ tipo: 'alvo', trecho: series[1] });
    expect(situacaoDaRota({ ...rota, precoAlvo: 899 }, series)).toBeNull();
  });

  it('preço antigo não entra no alvo nem na queda', () => {
    const antigos = [serie('BBB', 100, { recente: false })];
    expect(situacaoDaRota({ ...rota, precoAlvo: 900 }, antigos)).toBeNull();
    expect(situacaoDaRota(rota, [...antigos, serie('CCC', 990)])).toBeNull();
  });

  it('queda no limite exato e pouco acima dele', () => {
    expect(situacaoDaRota(rota, [serie('BBB', 750)])).toMatchObject({ tipo: 'queda', media: 1000, queda: 0.25 });
    expect(situacaoDaRota(rota, [serie('BBB', 751)])).toBeNull();
  });

  it('cada trecho é comparado com a média do próprio par, e vale a maior queda', () => {
    const series = [serie('BBB', 990), serie('CCC', 1400, { media: 2000 }), serie('DDD', 1500, { media: 3000 })];
    expect(situacaoDaRota(rota, series)).toMatchObject({ tipo: 'queda', trecho: { destino: 'DDD' }, queda: 0.5 });
  });

  it('sem média só o alvo destaca', () => {
    expect(situacaoDaRota(rota, [serie('BBB', 1, { media: null })])).toBeNull();
  });
});

describe('mensagemSemPrecoNovo', () => {
  it('diz desde quando o robô não acha preços', () => {
    const desde = '2026-12-22T08:00:00Z';
    expect(mensagemSemPrecoNovo(desde)).toBe(
      `O robô está rodando, mas não acha preços desde ${formatDateTimeBR(desde)}.`,
    );
  });
});
