import { describe, expect, it } from 'vitest';
import {
  brl,
  chaveSerie,
  datas,
  descreverDatas,
  descreverPassageiros,
  destaqueRota,
  escalas,
  fichaDaRota,
  idDoCartao,
  oQueOPrecoInclui,
  pontosDasSeries,
  regraAlerta,
  resumoDaRota,
  rotuloSerie,
} from './apoio';
import type { PontoPreco, RotaPassagem, SeriePreco } from '../../types/passagens';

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

describe('trecho', () => {
  it('chave e rótulo diferenciam ida e volta de só ida', () => {
    expect(chaveSerie(serie())).toBe('FOR-GRU 2027-01-10→2027-01-20');
    expect(chaveSerie(serie({ volta: null }))).toBe('FOR-GRU 2027-01-10');
    expect(rotuloSerie(serie())).toBe('FOR→GRU 10/01–20/01');
    expect(rotuloSerie(serie({ volta: null }))).toBe('FOR→GRU 10/01 só ida');
  });

  it('datas do trecho com volta e só ida', () => {
    expect(datas({ ida: '2027-01-10', volta: '2027-01-20' })).toBe('10/01/2027 – 20/01/2027');
    expect(datas({ ida: '2027-01-10', volta: null })).toBe('10/01/2027 (só ida)');
  });

  it('escalas: sem informação, direto, uma e várias', () => {
    expect(escalas(null)).toBe('—');
    expect(escalas(0)).toBe('direto');
    expect(escalas(1)).toBe('1 escala');
    expect(escalas(2)).toBe('2 escalas');
  });
});

describe('descreverDatas', () => {
  it('datas fixas: com volta e só ida, separadas por ponto', () => {
    const r = rota({
      datas: [
        { ida: '2027-01-10', volta: '2027-01-20' },
        { ida: '2027-02-01', volta: null },
      ],
    });
    expect(descreverDatas(r)).toBe('ida 10/01/2027, volta 20/01/2027 · 01/02/2027 (só ida)');
  });

  it('sem datas nem janela mostra traço', () => {
    expect(descreverDatas(rota())).toBe('—');
  });

  it('janela simples de ida e volta', () => {
    const r = rota({ janela: { inicio: '2027-01-01', fim: '2027-01-31', duracao: [5, 7] } });
    expect(descreverDatas(r)).toBe('de 01/01/2027 a 31/01/2027, viagem de 5 a 7 dias');
  });

  it('janela só ida, com passo maior que 1 e dias da semana', () => {
    const r = rota({ janela: { inicio: '2027-01-01', fim: '2027-01-31', passoDias: 3, diasSemana: [4, 6] } });
    expect(descreverDatas(r)).toBe('de 01/01/2027 a 31/01/2027, ida a cada 3 dias, só sex/dom (só ida)');
  });

  it('passo 1 e lista de dias vazia não aparecem', () => {
    const r = rota({ janela: { inicio: '2027-01-01', fim: '2027-01-31', passoDias: 1, diasSemana: [] } });
    expect(descreverDatas(r)).toBe('de 01/01/2027 a 31/01/2027 (só ida)');
  });

  it('datas fixas valem mais que a janela', () => {
    const r = rota({
      datas: [{ ida: '2027-01-10', volta: null }],
      janela: { inicio: '2027-01-01', fim: '2027-01-31' },
    });
    expect(descreverDatas(r)).toBe('10/01/2027 (só ida)');
  });
});

describe('descreverPassageiros', () => {
  it('só adultos, no singular e no plural', () => {
    expect(descreverPassageiros(rota())).toBe('1 adulto');
    expect(descreverPassageiros(rota({ adultos: 2 }))).toBe('2 adultos');
  });

  it('crianças e bebês aparecem só quando há, no singular e no plural', () => {
    expect(descreverPassageiros(rota({ adultos: 2, criancas: 1, bebesColo: 2, bebesAssento: 1 }))).toBe(
      '2 adultos, 1 criança, 2 bebês no colo, 1 bebê c/ assento',
    );
    expect(descreverPassageiros(rota({ criancas: 3, bebesAssento: 2 }))).toBe(
      '1 adulto, 3 crianças, 2 bebês c/ assento',
    );
  });
});

describe('regraAlerta e ficha', () => {
  it('com e sem preço-alvo', () => {
    expect(regraAlerta(rota())).toBe('Alerta 25% abaixo da média de 30 dias');
    expect(regraAlerta(rota({ precoAlvo: 1500 }))).toBe(
      `Alerta abaixo de ${brl(1500)} ou 25% abaixo da média de 30 dias`,
    );
  });

  it('ficha mostra tipo, escalas e preço-alvo em cada caso', () => {
    const campo = (r: RotaPassagem, nome: string) => fichaDaRota(r).find(([k]) => k === nome)?.[1];
    expect(campo(rota(), 'Destino')).toBe('GRU, CGH');
    expect(campo(rota({ adultos: 2 }), 'O preço inclui')).toBe('Total para 2 passageiros');
    expect(campo(rota(), 'Tipo')).toBe('Ida e volta');
    expect(campo(rota({ somenteIda: true }), 'Tipo')).toBe('Só ida');
    expect(campo(rota({ maxEscalas: null }), 'Escalas')).toBe('qualquer');
    expect(campo(rota({ maxEscalas: 0 }), 'Escalas')).toBe('só direto');
    expect(campo(rota({ maxEscalas: 2 }), 'Escalas')).toBe('até 2');
    expect(campo(rota(), 'Preço-alvo')).toBe('—');
    expect(campo(rota({ precoAlvo: 900 }), 'Preço-alvo')).toBe(brl(900));
    expect(campo(rota({ quedaPct: 30 }), 'Queda p/ alerta')).toBe('30% abaixo da média');
  });
});

describe('pontosDasSeries', () => {
  it('junta as buscas do mesmo minuto numa linha, uma chave por trecho, em ordem de tempo', () => {
    const a = serie({ pontos: [ponto(1000, '2026-12-10T12:01:40Z'), ponto(1100, '2026-12-10T10:00:00Z')] });
    const b = serie({ destino: 'CGH', pontos: [ponto(950, '2026-12-10T12:01:05Z')] });
    const t12 = Date.parse('2026-12-10T12:01:00Z');
    expect(pontosDasSeries([a, b])).toEqual([
      { t: Date.parse('2026-12-10T10:00:00Z'), [chaveSerie(a)]: 1100 },
      { t: t12, [chaveSerie(a)]: 1000, [chaveSerie(b)]: 950 },
    ]);
  });

  it('sem séries ou sem pontos não há linhas', () => {
    expect(pontosDasSeries([])).toEqual([]);
    expect(pontosDasSeries([serie()])).toEqual([]);
  });
});

describe('idDoCartao', () => {
  it('é o mesmo para o número da rota e para o texto da URL', () => {
    expect(idDoCartao(7)).toBe('rota-7');
    expect(idDoCartao('7')).toBe('rota-7');
  });
});

describe('oQueOPrecoInclui', () => {
  it('só adultos, no singular e no plural', () => {
    expect(oQueOPrecoInclui(rota())).toBe('Total para 1 passageiro');
    expect(oQueOPrecoInclui(rota({ adultos: 3 }))).toBe('Total para 3 passageiros');
  });

  it('criança e bebê com assento entram na conta como adulto', () => {
    expect(oQueOPrecoInclui(rota({ adultos: 2, criancas: 1 }))).toBe(
      'Total para 3 passageiros, criança contada como adulto',
    );
    expect(oQueOPrecoInclui(rota({ criancas: 2, bebesAssento: 1 }))).toBe(
      'Total para 4 passageiros, crianças contadas como adultos, bebê com assento contado como adulto',
    );
    expect(oQueOPrecoInclui(rota({ bebesAssento: 2 }))).toBe(
      'Total para 3 passageiros, bebês com assento contados como adultos',
    );
  });

  it('bebê de colo fica fora da conta e sem a taxa', () => {
    expect(oQueOPrecoInclui(rota({ adultos: 2, bebesColo: 1 }))).toBe(
      'Total para 2 passageiros, sem a taxa do bebê de colo',
    );
    expect(oQueOPrecoInclui(rota({ adultos: 2, bebesColo: 2 }))).toBe(
      'Total para 2 passageiros, sem a taxa dos bebês de colo',
    );
  });
});

describe('destaqueRota', () => {
  it('sem séries não destaca', () => {
    expect(destaqueRota(rota({ precoAlvo: 5000 }), [])).toBeNull();
  });

  it('no alvo mostra o preço do trecho mais barato', () => {
    const series = [serie({ ultimo: ponto(1200) }), serie({ destino: 'CGH', ultimo: ponto(1000) })];
    expect(destaqueRota(rota({ precoAlvo: 1000 }), series)).toEqual({
      alvo: 'rota-7',
      nome: 'Férias',
      situacao: `no alvo: ${brl(1000)}`,
      tom: 'success',
    });
  });

  it('abaixo da média mostra a queda', () => {
    expect(destaqueRota(rota(), [serie({ ultimo: ponto(900), media: 1200 })])).toEqual({
      alvo: 'rota-7',
      nome: 'Férias',
      situacao: '25% abaixo da média',
      tom: 'info',
    });
  });
});

describe('resumoDaRota', () => {
  const barato = serie({ ultimo: ponto(900), minimo: ponto(800) });
  const menorDeTodos = serie({ destino: 'CGH', ultimo: ponto(1000), minimo: ponto(700) });

  it('o trecho mais barato de agora, o menor já visto e a média do trecho de agora', () => {
    expect(resumoDaRota([menorDeTodos, barato])).toEqual({ agora: barato, menor: menorDeTodos, daMedia: barato });
  });

  it('preço antigo não vira o de agora, mas o menor já visto e a média continuam', () => {
    const antigos = [barato, menorDeTodos].map((s) => ({ ...s, recente: false }));
    expect(resumoDaRota(antigos)).toEqual({ agora: null, menor: antigos[1], daMedia: antigos[1] });
  });

  it('sem séries tudo vazio', () => {
    expect(resumoDaRota([])).toEqual({ agora: null, menor: null, daMedia: null });
  });
});
