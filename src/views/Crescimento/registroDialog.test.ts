import { describe, expect, it } from 'vitest';
import {
  avisoDaExclusao,
  camposInvalidos,
  consultaFechada,
  dadosDoRegistro,
  faltaResponder,
  formDaMarcada,
  formInicialDoRegistro,
  rotuloDaDescricao,
  temCampoInvalido,
  type FormDoRegistro,
} from './registroDialog';
import type { ConsultaMarcada, Foto, Medicao, MedidaAvaliada, Registro } from '../../types/crescimento';

const HOJE = '2026-12-19';

const medida = (valor: number) => ({ valor }) as MedidaAvaliada;

const registro = (campos: Partial<Registro> = {}): Registro =>
  ({
    id: 'r1',
    data: '2026-11-02',
    tipo: 'CONSULTA',
    texto: 'Tudo bem',
    profissional: 'Dra. Ana',
    proximaConsulta: '2027-01-10',
    album: null,
    medicao: { peso: medida(6.4), comprimento: medida(62.5), perimetro: null } as Medicao,
    fotos: [{ id: 'f1' } as Foto],
    ...campos,
  }) as Registro;

const form = (campos: Partial<FormDoRegistro> = {}): FormDoRegistro => ({
  ...formInicialDoRegistro(null, 'MOMENTO', HOJE),
  ...campos,
});

describe('formInicialDoRegistro', () => {
  it('registro novo começa vazio em hoje, com o tipo pedido', () => {
    expect(formInicialDoRegistro(null, 'PESAGEM', HOJE)).toEqual({
      tipo: 'PESAGEM',
      data: HOJE,
      descricao: '',
      peso: '',
      comprimento: '',
      perimetro: '',
      profissional: '',
      retorno: '',
    });
  });

  it('registro salvo traz os campos dele e as medidas com vírgula', () => {
    expect(formInicialDoRegistro(registro(), 'MOMENTO', HOJE)).toEqual({
      tipo: 'CONSULTA',
      data: '2026-11-02',
      descricao: 'Tudo bem',
      peso: '6,4',
      comprimento: '62,5',
      perimetro: '',
      profissional: 'Dra. Ana',
      retorno: '2027-01-10',
    });
  });

  it('registro sem medição nem textos fica com os campos vazios', () => {
    const vazio = registro({ medicao: null, texto: null, profissional: null, proximaConsulta: null });
    expect(formInicialDoRegistro(vazio, 'MOMENTO', HOJE)).toMatchObject({
      descricao: '',
      peso: '',
      profissional: '',
      retorno: '',
    });
  });
});

describe('dadosDoRegistro', () => {
  it('momento não leva medidas nem dados da consulta', () => {
    const dados = dadosDoRegistro(
      form({ descricao: 'Sorriu', peso: '6', profissional: 'x', retorno: '2027-01-01' }),
      null,
      [],
    );
    expect(dados).toEqual({
      data: HOJE,
      tipo: 'MOMENTO',
      texto: 'Sorriu',
      profissional: null,
      proximaConsulta: null,
      albumChave: null,
      albumTitulo: null,
      pesoKg: null,
      comprimentoCm: null,
      perimetroCm: null,
      fotoIds: [],
    });
  });

  it('pesagem leva as medidas em número; campo vazio vai nulo', () => {
    expect(
      dadosDoRegistro(form({ tipo: 'PESAGEM', peso: '6,25', comprimento: '', perimetro: '40' }), null, []),
    ).toMatchObject({ pesoKg: 6.25, comprimentoCm: null, perimetroCm: 40, profissional: null });
  });

  it('consulta leva o profissional e o retorno, se tiver', () => {
    expect(dadosDoRegistro(form({ tipo: 'CONSULTA', profissional: 'UBS', retorno: '' }), null, [])).toMatchObject({
      profissional: 'UBS',
      proximaConsulta: null,
    });
    expect(dadosDoRegistro(form({ tipo: 'CONSULTA', retorno: '2027-02-01' }), null, [])).toMatchObject({
      proximaConsulta: '2027-02-01',
    });
  });

  it('registro do álbum mantém a página; só o momento especial leva o título', () => {
    const doMesversario = registro({ album: { chave: 'm3', titulo: '3 meses', rotulo: 'Mêsversário' } });
    expect(dadosDoRegistro(form(), doMesversario, [])).toMatchObject({ albumChave: 'm3', albumTitulo: null });
    const doEspecial = registro({ album: { chave: 'especial-7', titulo: 'Praia', rotulo: 'Especial' } });
    expect(dadosDoRegistro(form(), doEspecial, [])).toMatchObject({ albumChave: 'especial-7', albumTitulo: 'Praia' });
  });

  it('leva as fotos na ordem', () => {
    expect(dadosDoRegistro(form(), null, [{ id: 'b' } as Foto, { id: 'a' } as Foto]).fotoIds).toEqual(['b', 'a']);
  });
});

describe('campos inválidos', () => {
  it('no momento as medidas não são conferidas', () => {
    const invalidos = camposInvalidos(form({ tipo: 'MOMENTO', peso: 'abc' }));
    expect(invalidos).toEqual({ peso: false, comprimento: false, perimetro: false });
    expect(temCampoInvalido(invalidos)).toBe(false);
  });

  it('com medidas, cada campo que não é número fica marcado', () => {
    const invalidos = camposInvalidos(form({ tipo: 'PESAGEM', peso: '6,2kg', comprimento: '', perimetro: '1.234,5' }));
    expect(invalidos).toEqual({ peso: true, comprimento: false, perimetro: true });
    expect(temCampoInvalido(invalidos)).toBe(true);
  });

  it('medidas certas ou vazias passam', () => {
    expect(temCampoInvalido(camposInvalidos(form({ tipo: 'CONSULTA', peso: '6,25', comprimento: ' ' })))).toBe(false);
  });
});

describe('rotuloDaDescricao', () => {
  it('um texto para cada tipo', () => {
    expect(rotuloDaDescricao('CONSULTA')).toBe('O que o médico disse');
    expect(rotuloDaDescricao('PESAGEM')).toBe('Observação');
    expect(rotuloDaDescricao('MOMENTO')).toBe('O que aconteceu?');
  });
});

describe('consulta marcada', () => {
  const marcada = (campos: Partial<ConsultaMarcada> = {}): ConsultaMarcada => ({
    id: 'c1',
    data: '2026-12-10',
    hora: null,
    profissional: 'UBS',
    retorno: false,
    dias: -9,
    ...campos,
  });

  it('só fecha a marcada quando a resposta é sim para ela', () => {
    expect(consultaFechada(marcada(), { id: 'c1', ehEla: true })).toBe('c1');
    expect(consultaFechada(marcada(), { id: 'c1', ehEla: false })).toBeNull();
    expect(consultaFechada(marcada(), { id: 'outra', ehEla: true })).toBeNull();
    expect(consultaFechada(marcada(), null)).toBeNull();
    expect(consultaFechada(null, { id: 'c1', ehEla: true })).toBeNull();
  });

  it('a pergunta só fica pendente enquanto a marcada da vez não tem resposta', () => {
    expect(faltaResponder(null, null)).toBe(false);
    expect(faltaResponder(marcada(), null)).toBe(true);
    expect(faltaResponder(marcada(), { id: 'outra', ehEla: true })).toBe(true);
    expect(faltaResponder(marcada(), { id: 'c1', ehEla: false })).toBe(false);
  });

  it('registrar a marcada já traz a data e o profissional; a futura fica em hoje', () => {
    expect(formDaMarcada(marcada(), HOJE)).toMatchObject({
      tipo: 'CONSULTA',
      data: '2026-12-10',
      profissional: 'UBS',
    });
    expect(formDaMarcada(marcada({ data: '2027-01-10', profissional: null }), HOJE)).toMatchObject({
      data: HOJE,
      profissional: '',
    });
  });

  const textoDaExclusao = 'As fotos e as medidas deste registro também serão apagadas.';
  const retornoSai = `${textoDaExclusao} Se o retorno dele ainda estiver marcado, ele também sai.`;

  it('excluir sem registro ou sem retorno fala só das fotos e medidas', () => {
    expect(avisoDaExclusao(null, '2027-01-01')).toBe(textoDaExclusao);
    expect(avisoDaExclusao(registro({ proximaConsulta: null }), '2027-01-01')).toBe(textoDaExclusao);
  });

  it('excluir com retorno futuro avisa que ele sai se ainda estiver marcado', () => {
    expect(avisoDaExclusao(registro({ proximaConsulta: '2027-01-10' }), '2027-01-01')).toBe(retornoSai);
  });

  it('excluir com retorno de hoje ainda avisa', () => {
    expect(avisoDaExclusao(registro({ proximaConsulta: '2027-01-10' }), '2027-01-10')).toBe(retornoSai);
  });

  it('excluir com retorno que já passou não fala do retorno', () => {
    expect(avisoDaExclusao(registro({ proximaConsulta: '2027-01-10' }), '2027-01-11')).toBe(textoDaExclusao);
  });
});
