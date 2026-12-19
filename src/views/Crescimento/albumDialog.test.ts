import { describe, expect, it } from 'vitest';
import {
  avisoDaDataPrevista,
  dadosDoCartao,
  dadosParaGuardar,
  formInicialDoLugar,
  nomeDoArquivoDoCartao,
  tituloDoDialogo,
  type FormDoLugar,
} from './albumDialog';
import type { Crianca, Foto, Lugar } from '../../types/crescimento';

const HOJE = '2026-12-19';

const lugar = (campos: Partial<Lugar> = {}): Lugar => ({
  chave: 'm3',
  tipo: 'MESVERSARIO',
  titulo: '3 meses',
  numero: '3',
  unidade: 'meses',
  dataPrevista: '2026-10-05',
  situacao: 'FEITO' as Lugar['situacao'],
  dias: null,
  registroId: null,
  data: null,
  texto: null,
  capa: null,
  quantidadeFotos: 0,
  pesoKg: null,
  ...campos,
});

const especial = (campos: Partial<Lugar> = {}) =>
  lugar({ chave: 'e1', tipo: 'ESPECIAL', titulo: 'Batizado', numero: null, unidade: null, ...campos });

const form = (campos: Partial<FormDoLugar> = {}): FormDoLugar => ({
  titulo: '',
  data: '2026-10-05',
  legenda: '',
  peso: '',
  ...campos,
});

const crianca = { nome: '  Fulana Teste', sexo: 'F' } as Crianca;
const foto = (id: string) => ({ id, urls: { media: `/fotos/${id}.jpg` } }) as Foto;

describe('tituloDoDialogo', () => {
  it('mêsversário, outro lugar ou momento novo', () => {
    expect(tituloDoDialogo(lugar())).toBe('Mêsversário · 3 meses');
    expect(tituloDoDialogo(especial())).toBe('Batizado');
    expect(tituloDoDialogo(lugar({ tipo: 'PRIMEIRA_VEZ', titulo: 'Primeiro passo' }))).toBe('Primeiro passo');
    expect(tituloDoDialogo(null)).toBe('Novo momento especial');
  });
});

describe('formInicialDoLugar', () => {
  it('momento especial novo começa vazio em hoje', () => {
    expect(formInicialDoLugar(null, HOJE)).toEqual({ titulo: '', data: HOJE, legenda: '', peso: '' });
  });

  it('lugar já guardado usa a data, o texto e o peso dele', () => {
    expect(formInicialDoLugar(lugar({ data: '2026-10-06', texto: 'Sorrindo', pesoKg: 6.25 }), HOJE)).toEqual({
      titulo: '',
      data: '2026-10-06',
      legenda: 'Sorrindo',
      peso: '6,25',
    });
  });

  it('sem data usa a prevista quando ela já passou, senão hoje', () => {
    expect(formInicialDoLugar(lugar({ dataPrevista: '2026-10-05' }), HOJE).data).toBe('2026-10-05');
    expect(formInicialDoLugar(lugar({ dataPrevista: HOJE }), HOJE).data).toBe(HOJE);
    expect(formInicialDoLugar(lugar({ dataPrevista: '2027-01-05' }), HOJE).data).toBe(HOJE);
    expect(formInicialDoLugar(lugar({ dataPrevista: null }), HOJE).data).toBe(HOJE);
  });

  it('só o momento especial traz o título para editar', () => {
    expect(formInicialDoLugar(especial(), HOJE).titulo).toBe('Batizado');
    expect(formInicialDoLugar(lugar(), HOJE).titulo).toBe('');
  });
});

describe('dadosParaGuardar', () => {
  it('mêsversário leva o peso e não leva o título', () => {
    expect(
      dadosParaGuardar(lugar(), form({ titulo: 'x', peso: '6,25', legenda: 'Oi' }), [foto('a'), foto('b')]),
    ).toEqual({
      data: '2026-10-05',
      texto: 'Oi',
      albumTitulo: null,
      pesoKg: 6.25,
      fotoIds: ['a', 'b'],
    });
  });

  it('momento especial, novo ou salvo, leva o título e não leva o peso', () => {
    const esperado = { albumTitulo: 'Praia', pesoKg: null };
    expect(dadosParaGuardar(null, form({ titulo: 'Praia', peso: '6' }), [])).toMatchObject(esperado);
    expect(dadosParaGuardar(especial(), form({ titulo: 'Praia', peso: '6' }), [])).toMatchObject(esperado);
  });

  it('primeira vez não leva título nem peso', () => {
    expect(dadosParaGuardar(lugar({ tipo: 'PRIMEIRA_VEZ' }), form({ titulo: 'x', peso: '6' }), [])).toMatchObject({
      albumTitulo: null,
      pesoKg: null,
    });
  });

  it('mêsversário sem peso manda nulo', () => {
    expect(dadosParaGuardar(lugar(), form(), []).pesoKg).toBeNull();
  });
});

describe('dadosDoCartao', () => {
  it('mêsversário com peso: número, unidade, título do lugar e peso no detalhe', () => {
    expect(dadosDoCartao(lugar(), form({ peso: '6,25' }), crianca, foto('capa'))).toEqual({
      fotoUrl: '/fotos/capa.jpg',
      numero: '3',
      unidade: 'meses',
      titulo: '3 meses',
      nome: '  Fulana Teste',
      data: '5 de outubro de 2026',
      detalhe: '6,250 kg',
      sexo: 'F',
    });
  });

  it('mêsversário sem peso fica sem detalhe', () => {
    expect(dadosDoCartao(lugar(), form(), crianca, foto('capa')).detalhe).toBeNull();
  });

  it('momento especial usa o título digitado ou "Momento especial"', () => {
    expect(dadosDoCartao(especial(), form({ titulo: 'Praia' }), crianca, foto('c')).titulo).toBe('Praia');
    expect(dadosDoCartao(null, form(), crianca, foto('c'))).toMatchObject({
      titulo: 'Momento especial',
      numero: null,
      unidade: null,
      detalhe: null,
    });
  });
});

describe('nomeDoArquivoDoCartao', () => {
  it('primeiro nome e a chave do lugar', () => {
    expect(nomeDoArquivoDoCartao(crianca, lugar())).toBe('Fulana-m3.jpg');
    expect(nomeDoArquivoDoCartao(crianca, null)).toBe('Fulana-momento.jpg');
  });
});

describe('avisoDaDataPrevista', () => {
  it('mêsversário e nascimento mostram a data prevista', () => {
    expect(avisoDaDataPrevista(lugar())).toBe('Mêsversário em 5 de outubro de 2026.');
    expect(avisoDaDataPrevista(lugar({ chave: 'nascimento', dataPrevista: '2026-07-05' }))).toBe(
      'Nascimento em 5 de julho de 2026.',
    );
  });

  it('sem data prevista, outro tipo ou momento novo não têm aviso', () => {
    expect(avisoDaDataPrevista(lugar({ dataPrevista: null }))).toBeNull();
    expect(avisoDaDataPrevista(especial({ dataPrevista: '2026-10-05' }))).toBeNull();
    expect(avisoDaDataPrevista(null)).toBeNull();
  });
});
