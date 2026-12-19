import { describe, expect, it } from 'vitest';
import {
  chaveDoAlerta,
  detalheDaPausada,
  mensagemDaPausa,
  mensagemDaRemocao,
  mensagemDoSalvo,
  rodapeDaMediaDasBuscas,
  rodapeDoAgora,
  rodapeDoMenor,
  seriesDaRota,
  subtituloDaRota,
  subtituloDasPassagens,
} from './telaDePassagens';
import { brl, descreverDatas, regraAlerta } from './apoio';
import { formatDateTimeBR } from '../../utils/format';
import type { AlertaPassagem, PontoPreco, RotaPassagem, SeriePreco } from '../../types/passagens';

const rota = (campos: Partial<RotaPassagem> = {}): RotaPassagem => ({
  id: 7,
  nome: 'Férias',
  ativa: true,
  origem: ['FOR'],
  destino: ['GRU', 'CGH'],
  datas: [],
  janela: null,
  somenteIda: false,
  precoAlvo: null,
  maxEscalas: 1,
  quedaPct: 25,
  adultos: 1,
  criancas: 0,
  bebesAssento: 0,
  bebesColo: 0,
  ...campos,
});

const ponto = (preco: number, em = '2026-12-10T12:00:00Z'): PontoPreco => ({ em, preco, cias: 'LATAM', escalas: 0 });

const serie = (campos: Partial<SeriePreco> = {}): SeriePreco => ({
  rota: 'Férias',
  origem: 'FOR',
  destino: 'GRU',
  ida: '2027-01-10',
  volta: '2027-01-20',
  url: 'https://exemplo.test/voo',
  pontos: [],
  ultimo: ponto(1000),
  minimo: ponto(900),
  maximo: 1500,
  media: 1200,
  buscas: 10,
  ...campos,
});

describe('subtituloDasPassagens', () => {
  it('diz quando atualizou e de quanto em quanto tempo busca', () => {
    expect(subtituloDasPassagens({ geradoEm: '2026-12-10T12:00:00Z', intervaloHoras: 4 })).toBe(
      `Última atualização ${formatDateTimeBR('2026-12-10T12:00:00Z')} · busca a cada 4 h no Google Flights`,
    );
  });

  it('sem dados explica o que é a tela', () => {
    expect(subtituloDasPassagens(null)).toBe('Histórico de preços do robô de passagens');
  });
});

describe('seriesDaRota', () => {
  it('fica só com os trechos da rota pelo nome', () => {
    const historico = [serie({ rota: 'Férias', destino: 'GRU' }), serie({ rota: 'Natal', destino: 'REC' })];
    expect(seriesDaRota(historico, rota({ nome: 'Férias' })).map((s) => s.destino)).toEqual(['GRU']);
  });

  it('sem histórico fica vazio', () => {
    expect(seriesDaRota(undefined, rota())).toEqual([]);
  });
});

describe('rodapés do resumo da rota', () => {
  it('o agora mostra o trecho e a companhia', () => {
    expect(rodapeDoAgora(serie())).toBe('FOR→GRU · LATAM');
  });

  it('o menor mostra o trecho e quando', () => {
    expect(rodapeDoMenor(serie())).toBe(`FOR→GRU em ${formatDateTimeBR('2026-12-10T12:00:00Z')}`);
  });

  it('sem trecho não há rodapé', () => {
    expect(rodapeDoAgora(null)).toBeUndefined();
    expect(rodapeDoMenor(null)).toBeUndefined();
  });

  it('a média conta as buscas no singular e no plural', () => {
    expect(rodapeDaMediaDasBuscas(1)).toBe('1 busca');
    expect(rodapeDaMediaDasBuscas(0)).toBe('0 buscas');
    expect(rodapeDaMediaDasBuscas(12)).toBe('12 buscas');
  });
});

describe('subtituloDaRota e detalheDaPausada', () => {
  it('o cartão junta aeroportos, datas e a regra do alerta', () => {
    const r = rota();
    expect(subtituloDaRota(r)).toBe(`FOR → GRU, CGH · ${descreverDatas(r)} · ${regraAlerta(r)}`);
  });

  it('a pausada mostra o preço-alvo só quando tem', () => {
    const r = rota();
    expect(detalheDaPausada(r)).toBe(`FOR → GRU, CGH · ${descreverDatas(r)}`);
    expect(detalheDaPausada(rota({ precoAlvo: 1500 }))).toBe(
      `FOR → GRU, CGH · ${descreverDatas(r)} · alvo ${brl(1500)}`,
    );
  });
});

describe('mensagens', () => {
  it('pausar e voltar a monitorar', () => {
    expect(mensagemDaPausa(rota({ ativa: true }))).toBe('"Férias" pausada.');
    expect(mensagemDaPausa(rota({ ativa: false }))).toBe('"Férias" voltou a ser monitorada.');
  });

  it('remover com e sem o histórico', () => {
    expect(mensagemDaRemocao('Férias', false)).toBe('"Férias" removida.');
    expect(mensagemDaRemocao('Férias', true)).toBe('"Férias" removida com o histórico.');
  });

  it('salvar uma rota editada ou criar uma nova', () => {
    expect(mensagemDoSalvo(rota())).toBe('"Férias" salva.');
    expect(mensagemDoSalvo(null)).toBe('Rota criada. O robô já começa a buscar.');
  });
});

describe('chaveDoAlerta', () => {
  it('junta rota, trecho e datas, com ou sem volta', () => {
    const alerta: AlertaPassagem = {
      rota: 'Férias',
      origem: 'FOR',
      destino: 'GRU',
      ida: '2027-01-10',
      volta: null,
      preco: 900,
      em: '2026-12-10T12:00:00Z',
    };
    expect(chaveDoAlerta(alerta)).toBe('Férias|FOR|GRU|2027-01-10|null');
    expect(chaveDoAlerta({ ...alerta, volta: '2027-01-20' })).toBe('Férias|FOR|GRU|2027-01-10|2027-01-20');
  });
});
