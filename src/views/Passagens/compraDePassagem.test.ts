import { describe, expect, it } from 'vitest';
import type { CompraPassagem, RotaPassagem, SeriePreco } from '../../types/passagens';
import {
  avisoDaGravacao,
  comparacaoComAMedia,
  compraCompleta,
  dadosDaCompra,
  dadosDaRota,
  dadosDoTrecho,
  errosDaCompra,
  paraCompraInput,
  type FormCompra,
} from './compraDePassagem';

const FORM: FormCompra = {
  origem: 'AAA',
  destino: 'BBB',
  ida: '2027-03-10',
  volta: '2027-03-17',
  companhia: 'Cia Teste',
  valor: '1.234,50',
};

const COMPRA: CompraPassagem = {
  id: 40,
  rota: 'Rota Teste',
  origem: 'AAA',
  destino: 'BBB',
  ida: '2027-03-10',
  volta: null,
  companhia: null,
  valorPago: 1234.5,
  mediaDaEpoca: 1500,
  compradaEm: '2026-12-24T15:00:00Z',
  naMinhaAgenda: true,
};

const ponto = (preco: number) => ({ em: '2026-12-24T12:00:00Z', preco, cias: 'Cia Teste', escalas: 0 });

const serie = (destino: string, preco: number, recente: boolean): SeriePreco => ({
  rota: 'Rota Teste',
  origem: 'AAA',
  destino,
  ida: '2027-03-10',
  volta: '2027-03-17',
  url: '',
  pontos: [],
  ultimo: ponto(preco),
  recente,
  minimo: ponto(preco),
  maximo: preco,
  media: null,
  buscasDaMedia: 1,
  buscas: 1,
});

const rota = (campos: Partial<RotaPassagem>): RotaPassagem => ({
  id: 7,
  nome: 'Rota Teste',
  ativa: true,
  vencida: false,
  origem: ['AAA'],
  destino: ['BBB'],
  datas: [{ ida: '2027-05-01', volta: null }],
  janela: null,
  somenteIda: true,
  precoAlvo: null,
  maxEscalas: null,
  quedaPct: 25,
  adultos: 1,
  criancas: 0,
  bebesAssento: 0,
  bebesColo: 0,
  primeiraIda: null,
  trintaDias: null,
  validadeMinutos: 1440,
  ...campos,
});

describe('abertura do formulário', () => {
  it('pelo trecho já traz o preço de agora, as datas e a companhia', () => {
    expect(dadosDoTrecho(serie('BBB', 1234, true))).toEqual({ ...FORM, valor: '1.234,00' });
  });

  it('preço que não é mais o de agora não entra como valor pago', () => {
    expect(dadosDoTrecho(serie('BBB', 1234, false))).toEqual({ ...FORM, companhia: '', valor: '' });
  });

  it('pela rota usa o trecho mais barato de agora', () => {
    const series = [serie('CCC', 300, false), serie('DDD', 900, true), serie('BBB', 800, true)];
    expect(dadosDaRota(rota({}), series)).toEqual({ ...FORM, valor: '800,00' });
  });

  it('sem preço de agora só preenche o que a rota tem uma vez só', () => {
    expect(dadosDaRota(rota({}), [serie('CCC', 300, false)])).toEqual({
      origem: 'AAA',
      destino: 'BBB',
      ida: '2027-05-01',
      volta: '',
      companhia: '',
      valor: '',
    });
    const varios = rota({
      origem: ['AAA', 'EEE'],
      destino: ['BBB', 'CCC'],
      datas: [
        { ida: '2027-05-01', volta: null },
        { ida: '2027-06-01', volta: '2027-06-08' },
      ],
    });
    expect(dadosDaRota(varios, [])).toEqual({ origem: '', destino: '', ida: '', volta: '', companhia: '', valor: '' });
    expect(dadosDaRota(rota({ datas: [] }), []).ida).toBe('');
    expect(dadosDaRota(rota({ datas: [{ ida: '2027-06-01', volta: '2027-06-08' }] }), []).volta).toBe('2027-06-08');
  });

  it('editar e salvar sem mudar nada mantém a compra', () => {
    const { origem, destino, ida, volta, companhia, valorPago } = COMPRA;
    expect(paraCompraInput(dadosDaCompra(COMPRA))).toEqual({ origem, destino, ida, volta, companhia, valorPago });
    expect(paraCompraInput(dadosDaCompra({ ...COMPRA, volta: '2027-03-20', companhia: 'Cia' }))).toMatchObject({
      volta: '2027-03-20',
      companhia: 'Cia',
    });
  });
});

describe('erros e envio', () => {
  it.each(['0', '0,00', '-10', 'abc', '10,123', '1.000.000,01'])('valor "%s" é recusado', (valor) => {
    expect(errosDaCompra({ ...FORM, valor }).valor).toBe('De 0,01 a 1.000.000. Ex.: 1.234,50');
  });

  it.each(['0,01', '1.000.000', '1234,5', 'R$ 90'])('valor "%s" passa', (valor) => {
    expect(errosDaCompra({ ...FORM, valor })).toEqual({});
  });

  it('valor vazio não abre o campo em vermelho, mas trava o botão', () => {
    expect(errosDaCompra({ ...FORM, valor: '' })).toEqual({});
    expect(compraCompleta({ ...FORM, valor: ' ' })).toBe(false);
  });

  it('volta antes da ida é erro; no mesmo dia, vazia ou sem a ida não é', () => {
    expect(errosDaCompra({ ...FORM, volta: '2027-03-09' }).volta).toBe('Antes da ida');
    for (const datas of [{ volta: FORM.ida }, { volta: '' }, { ida: '' }])
      expect(errosDaCompra({ ...FORM, ...datas })).toEqual({});
  });

  it('origem e destino iguais são erro mesmo com letra minúscula, mas não vazios', () => {
    expect(errosDaCompra({ ...FORM, destino: ' aaa' }).destino).toBe('Igual à origem');
    expect(errosDaCompra({ ...FORM, origem: '', destino: '' })).toEqual({});
  });

  it('só fica completa com os dois aeroportos, a ida e o valor', () => {
    expect(compraCompleta(FORM)).toBe(true);
    expect(compraCompleta({ ...FORM, volta: '', companhia: '' })).toBe(true);
    for (const falta of [{ origem: 'AA' }, { origem: '' }, { destino: 'B1B' }, { ida: '' }, { valor: '' }])
      expect(compraCompleta({ ...FORM, ...falta })).toBe(false);
  });

  it('envia aeroporto em maiúsculas e campo vazio como nulo', () => {
    expect(paraCompraInput({ ...FORM, origem: ' aaa', volta: '', companhia: '  ' })).toEqual({
      origem: 'AAA',
      destino: 'BBB',
      ida: '2027-03-10',
      volta: null,
      companhia: null,
      valorPago: 1234.5,
    });
  });
});

describe('comparação com a média da época', () => {
  it.each([
    [750, 1000, '25% abaixo da média da época', 'success'],
    [1100, 1000, '10% acima da média da época', 'warning'],
    [1000, 1000, 'na média da época', 'neutral'],
    [996, 1000, 'na média da época', 'neutral'],
    [1004, 1000, 'na média da época', 'neutral'],
    [995, 1000, '1% abaixo da média da época', 'success'],
  ])('pago %d com média %d', (valorPago, mediaDaEpoca, texto, tom) => {
    expect(comparacaoComAMedia({ valorPago, mediaDaEpoca })).toEqual({ texto, tom });
  });

  it('sem média diz que não havia', () => {
    expect(comparacaoComAMedia({ valorPago: 10, mediaDaEpoca: null })).toEqual({
      texto: 'sem média na época',
      tom: 'neutral',
    });
  });
});

describe('aviso depois de gravar', () => {
  const minha = { compra: COMPRA, falhouNaAgenda: false };

  it('diz o que aconteceu com a rota', () => {
    expect(avisoDaGravacao('nova', minha)).toEqual(['Compra registrada. "Rota Teste" foi pausada.', 'success']);
    expect(avisoDaGravacao('edicao', minha)).toEqual(['Compra atualizada.', 'success']);
  });

  it('avisa quando só a Agenda falhou', () => {
    expect(avisoDaGravacao('nova', { ...minha, falhouNaAgenda: true })).toEqual([
      'Compra registrada e rota pausada, mas a viagem não entrou na Agenda. Marque por lá.',
      'warning',
    ]);
    expect(avisoDaGravacao('edicao', { ...minha, falhouNaAgenda: true })).toEqual([
      'Compra atualizada, mas o compromisso na Agenda não mudou. Ajuste por lá.',
      'warning',
    ]);
    const deOutraPessoa = { compra: { ...COMPRA, naMinhaAgenda: false }, falhouNaAgenda: true };
    expect(avisoDaGravacao('edicao', deOutraPessoa)[0]).toBe(
      'Compra atualizada, mas o compromisso está na Agenda de quem comprou e não mudou.',
    );
  });
});
