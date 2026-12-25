import { describe, expect, it } from 'vitest';
import {
  chaveDoAlerta,
  detalheDaPausada,
  faltaParaAIda,
  mensagemDaPausa,
  mensagemDaRemocao,
  mensagemDoSalvo,
  precoDeAgora,
  quandoFoiVisto,
  rodapeDaMedia,
  rodapeDoAgora,
  rodapeDoMenor,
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
  vencida: false,
  primeiraIda: '2027-01-10',
  trintaDias: null,
  validadeMinutos: 1440,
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
  recente: true,
  minimo: ponto(900),
  maximo: 1500,
  media: 1200,
  buscasDaMedia: 10,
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

describe('idade do preço', () => {
  const INSTANTE = Date.parse('2026-12-10T15:00:00Z');

  it('diz há quanto tempo o preço foi visto', () => {
    expect(quandoFoiVisto(serie(), INSTANTE)).toBe('visto há 3 h');
    expect(quandoFoiVisto(serie({ ultimo: ponto(1000, '2026-12-05T15:00:00Z') }), INSTANTE)).toBe('visto há 5 dias');
  });

  it('preço antigo não aparece como o de agora', () => {
    expect(precoDeAgora(serie())).toBe(brl(1000));
    expect(precoDeAgora(serie({ recente: false }))).toBe('sem preço recente');
  });

  it('o agora mostra o trecho, a companhia e a idade', () => {
    expect(rodapeDoAgora(serie(), INSTANTE)).toBe('FOR→GRU · LATAM · visto há 3 h');
    expect(rodapeDoAgora(null)).toBe('sem preço recente');
  });
});

describe('rodapés do menor e da média', () => {
  it('o menor mostra o trecho e quando', () => {
    expect(rodapeDoMenor(serie())).toBe(`FOR→GRU em ${formatDateTimeBR('2026-12-10T12:00:00Z')}`);
    expect(rodapeDoMenor(null)).toBeUndefined();
  });

  it('a média diz de que trecho é e quantas buscas teve', () => {
    expect(rodapeDaMedia(serie({ buscasDaMedia: 12 }), 10)).toBe('FOR→GRU · 12 buscas');
    expect(rodapeDaMedia(serie({ buscasDaMedia: 1 }), 1)).toBe('FOR→GRU · 1 busca');
    expect(rodapeDaMedia(serie({ media: null, buscasDaMedia: 6 }), 10)).toBe(
      'FOR→GRU · ainda sem média (6 de 10 buscas)',
    );
    expect(rodapeDaMedia(null, 10)).toBeUndefined();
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
      precoAgora: null,
    };
    expect(chaveDoAlerta(alerta)).toBe('Férias|FOR|GRU|2027-01-10|null');
    expect(chaveDoAlerta({ ...alerta, volta: '2027-01-20' })).toBe('Férias|FOR|GRU|2027-01-10|2027-01-20');
  });
});

describe('faltaParaAIda', () => {
  it('conta os dias até a primeira ida', () => {
    expect(faltaParaAIda(45)).toBe('Faltam 45 dias para a primeira ida.');
    expect(faltaParaAIda(2)).toBe('Faltam 2 dias para a primeira ida.');
    expect(faltaParaAIda(1)).toBe('Falta 1 dia para a primeira ida.');
  });

  it('não conta quando a ida é hoje, já passou ou não existe', () => {
    expect(faltaParaAIda(0)).toBeNull();
    expect(faltaParaAIda(-1)).toBeNull();
    expect(faltaParaAIda(null)).toBeNull();
  });
});
