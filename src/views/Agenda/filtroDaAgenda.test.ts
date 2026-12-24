import { describe, expect, it } from 'vitest';
import { itemAgenda } from '../../test/fabricas';
import {
  alternarTipo,
  filtrarTela,
  parametroDosOcultos,
  semOsTipos,
  textoDoVazio,
  textoDosOcultos,
  tiposDaLegenda,
  tiposOcultos,
} from './filtroDaAgenda';

const reuniao = itemAgenda({ chave: 'reuniao' });
const luz = itemAgenda({ chave: 'luz', tipo: 'CONTA' });
const natal = itemAgenda({ chave: 'natal', tipo: 'FERIADO' });

describe('tiposOcultos', () => {
  it('lê os tipos do endereço na ordem da legenda, sem repetir', () => {
    expect(tiposOcultos('FATURA,CONTA,FATURA')).toEqual(['CONTA', 'FATURA']);
  });

  it('sem parâmetro, vazio ou desconhecido não esconde nada', () => {
    expect(tiposOcultos(null)).toEqual([]);
    expect(tiposOcultos('')).toEqual([]);
    expect(tiposOcultos('NADA,conta,toString')).toEqual([]);
    expect(tiposOcultos('NADA,VACINA')).toEqual(['VACINA']);
  });
});

describe('parametroDosOcultos', () => {
  it('junta os tipos, e sem nenhum o parâmetro sai do endereço', () => {
    expect(parametroDosOcultos(['CONTA', 'FATURA'])).toBe('CONTA,FATURA');
    expect(parametroDosOcultos([])).toBeNull();
  });
});

describe('alternarTipo', () => {
  it('esconde o que estava à mostra e mostra o que estava escondido, sem mexer nos outros', () => {
    expect(alternarTipo(['FATURA'], 'CONTA')).toEqual(['CONTA', 'FATURA']);
    expect(alternarTipo(['CONTA', 'FATURA'], 'CONTA')).toEqual(['FATURA']);
    expect(alternarTipo(['CONTA'], 'CONTA')).toEqual([]);
  });
});

describe('semOsTipos', () => {
  it('tira só os itens dos tipos escondidos', () => {
    expect(semOsTipos([reuniao, luz, natal], ['CONTA'])).toEqual([reuniao, natal]);
    expect(semOsTipos([reuniao, luz], [])).toEqual([reuniao, luz]);
    expect(semOsTipos([luz], ['CONTA'])).toEqual([]);
  });
});

describe('tiposDaLegenda', () => {
  it('mostra os tipos presentes na ordem das cores, uma vez cada', () => {
    expect(tiposDaLegenda([natal, luz, luz], [])).toEqual(['CONTA', 'FERIADO']);
    expect(tiposDaLegenda([], [])).toEqual([]);
  });

  it('o tipo escondido continua na legenda mesmo sem item no período', () => {
    expect(tiposDaLegenda([reuniao], ['VACINA'])).toEqual(['COMPROMISSO', 'VACINA']);
  });
});

describe('textoDosOcultos', () => {
  it('singular e plural', () => {
    expect(textoDosOcultos(1)).toBe('1 item oculto pelo filtro');
    expect(textoDosOcultos(2)).toBe('2 itens ocultos pelo filtro');
  });
});

describe('textoDoVazio', () => {
  it('só diz que não há nada marcado quando o filtro não escondeu nada', () => {
    expect(textoDoVazio('hoje', false)).toBe('Nada marcado hoje.');
    expect(textoDoVazio('neste período', false)).toBe('Nada marcado neste período.');
    expect(textoDoVazio('hoje', true)).toBe('Nada à mostra hoje: há itens ocultos pelo filtro.');
    expect(textoDoVazio('neste período', true)).toBe('Nada à mostra neste período: há itens ocultos pelo filtro.');
  });
});

describe('filtrarTela', () => {
  const dias = ['2026-12-10', '2026-12-11', '2026-12-12'];
  const pendente = itemAgenda({ chave: 'pendente', data: '2026-12-03' });
  const deHoje = itemAgenda({ chave: 'de-hoje', data: '2026-12-10' });
  const conta = itemAgenda({ chave: 'conta', tipo: 'CONTA', data: '2026-12-11' });
  const viagem = itemAgenda({ chave: 'viagem', tipo: 'GOOGLE', data: '2026-12-09', dataFim: '2026-12-11' });
  const tela = { doPeriodo: [deHoje, conta, viagem], paraTras: [pendente] };

  it('sem filtro mostra tudo e não conta ocultos', () => {
    const filtrada = filtrarTela(tela, dias, []);
    expect(filtrada.tipos).toEqual(['COMPROMISSO', 'CONTA', 'GOOGLE']);
    expect(filtrada.paraTras).toEqual([pendente]);
    expect([...filtrada.porDia.keys()].sort()).toEqual(['2026-12-10', '2026-12-11']);
    expect(filtrada.quantosOcultos).toBe(0);
    expect(filtrada.diasComOcultos.size).toBe(0);
  });

  it('esconder compromisso tira também o que ficou para trás e conta os dois', () => {
    const filtrada = filtrarTela(tela, dias, ['COMPROMISSO']);
    expect(filtrada.paraTras).toEqual([]);
    expect(filtrada.porDia.get('2026-12-10')).toEqual([viagem]);
    expect(filtrada.quantosOcultos).toBe(2);
    expect([...filtrada.diasComOcultos]).toEqual(['2026-12-10']);
    expect(filtrada.tipos).toContain('COMPROMISSO');
  });

  it('o de vários dias conta uma vez, mas marca cada dia em que foi escondido', () => {
    const filtrada = filtrarTela(tela, dias, ['GOOGLE']);
    expect(filtrada.paraTras).toEqual([pendente]);
    expect(filtrada.quantosOcultos).toBe(1);
    expect([...filtrada.diasComOcultos]).toEqual(['2026-12-10', '2026-12-11']);
  });

  it('o que ficou para trás e está oculto não marca nenhum dia do período', () => {
    const filtrada = filtrarTela({ doPeriodo: [], paraTras: [pendente] }, dias, ['COMPROMISSO']);
    expect(filtrada.quantosOcultos).toBe(1);
    expect(filtrada.diasComOcultos.size).toBe(0);
  });
});
