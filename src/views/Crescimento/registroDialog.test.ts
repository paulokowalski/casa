import { describe, expect, it } from 'vitest';
import {
  avisoDaExclusao,
  avisoDaMedida,
  avisosDasMedidas,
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

describe('avisoDaMedida', () => {
  const medicao = (id: string, data: string, campos: Partial<Medicao>): Medicao =>
    ({ id, data, peso: null, comprimento: null, perimetro: null, ...campos }) as Medicao;
  const anteriores = [
    medicao('m1', '2026-11-16', { peso: medida(7.35), comprimento: medida(60) }),
    medicao('m0', '2026-10-01', { peso: medida(6), perimetro: medida(40) }),
  ];

  it('campo vazio ou que não é número não avisa', () => {
    expect(avisoDaMedida('peso', '', anteriores, '2026-12-01', null)).toBeNull();
    expect(avisoDaMedida('peso', '7,3kg', anteriores, '2026-12-01', null)).toBeNull();
  });

  it('medida perto da anterior não avisa', () => {
    expect(avisoDaMedida('peso', '7,6', anteriores, '2026-12-16', null)).toBeNull();
    expect(avisoDaMedida('comprimento', '62', anteriores, '2026-12-16', null)).toBeNull();
  });

  it('vírgula no lugar errado avisa com a última medida', () => {
    expect(avisoDaMedida('peso', '73,5', anteriores, '2026-12-16', null)).toBe(
      '73,50 kg está certo? A última foi 7,350 kg em 16 nov 2026.',
    );
  });

  it('salto grande demais para os dias que passaram avisa', () => {
    expect(avisoDaMedida('comprimento', '70', anteriores, '2026-11-26', null)).toBe(
      '70 cm está certo? A última foi 60 cm em 16 nov 2026.',
    );
  });

  it('queda grande do peso avisa e a pequena não', () => {
    expect(avisoDaMedida('peso', '6', anteriores, '2026-12-16', null)).toBe(
      '6,000 kg está certo? A última foi 7,350 kg em 16 nov 2026.',
    );
    expect(avisoDaMedida('peso', '6,8', anteriores, '2026-12-16', null)).toBeNull();
  });

  it('altura que diminui mais de 3 cm avisa; cabeça 1 cm menor não', () => {
    expect(avisoDaMedida('comprimento', '56', anteriores, '2026-12-16', null)).toBe(
      '56 cm está certo? A última foi 60 cm em 16 nov 2026.',
    );
    expect(avisoDaMedida('perimetro', '39', anteriores, '2026-12-16', null)).toBeNull();
  });

  it('sem medida anterior avisa só o que não cabe numa criança', () => {
    expect(avisoDaMedida('peso', '0,3', [], '2026-12-16', null)).toBe('0,300 kg está certo? Confira a vírgula.');
    expect(avisoDaMedida('perimetro', '450', [], '2026-12-16', null)).toBe('450 cm está certo? Confira a vírgula.');
    expect(avisoDaMedida('comprimento', '50', [], '2026-12-16', null)).toBeNull();
  });

  it('medida de antes da data registrada é a que conta, a de depois não', () => {
    expect(avisoDaMedida('peso', '6,3', anteriores, '2026-10-20', null)).toBeNull();
    expect(avisoDaMedida('peso', '3,5', anteriores, '2026-09-01', null)).toBeNull();
  });

  it('ao editar, a própria medida não conta como a anterior', () => {
    const comAPropria = [medicao('m2', '2026-12-16', { peso: medida(73.5) }), ...anteriores];
    expect(avisoDaMedida('peso', '7,5', comAPropria, '2026-12-16', 'm2')).toBeNull();
    expect(avisoDaMedida('peso', '7,5', comAPropria, '2026-12-16', null)).not.toBeNull();
  });
});

describe('avisosDasMedidas', () => {
  const anteriores = [
    { id: 'm1', data: '2026-11-16', peso: medida(7.35), comprimento: null, perimetro: null } as Medicao,
  ];

  it('avisa cada campo de medida da pesagem', () => {
    const avisos = avisosDasMedidas(
      form({ tipo: 'PESAGEM', data: '2026-12-16', peso: '73,5', perimetro: '41' }),
      anteriores,
      null,
    );
    expect(avisos).toEqual({
      peso: '73,50 kg está certo? A última foi 7,350 kg em 16 nov 2026.',
      comprimento: null,
      perimetro: null,
    });
  });

  it('momento não tem medidas para avisar', () => {
    expect(avisosDasMedidas(form({ tipo: 'MOMENTO', peso: '73,5' }), anteriores, null)).toEqual({
      peso: null,
      comprimento: null,
      perimetro: null,
    });
  });
});
