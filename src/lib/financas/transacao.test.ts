import { describe, expect, it } from 'vitest';
import {
  PARCELAS_POSSIVEIS,
  abaDeAbertura,
  ajudaDaFatura,
  dialogoLargo,
  indiceDoMes,
  compraDosDados,
  dadosDaParcela,
  dadosDeCompraNova,
  erroDaReversao,
  erroDoCancelamento,
  erroDosDados,
  estornoDaParcela,
  guardarUltima,
  lerUltima,
  mensagemDeSalvo,
  mensagemDoCancelamento,
  mudarDados,
  pagasSugeridas,
  podeCancelar,
  resolverId,
  rotuloDoBotaoDeCancelar,
  type DadosDaCompra,
} from './transacao';
import { parcela } from '../../test/fabricas';
import type { Item, TipoDeLancamento } from '../../types/financas';

const cartoes: TipoDeLancamento[] = [
  { codigo: '1', descricao: 'Nubank', diaFechamento: 25, diaVencimento: 5 },
  { codigo: '2', descricao: 'Itaú', diaFechamento: null, diaVencimento: 10 },
];
const categorias: Item[] = [{ codigo: '10', descricao: 'Casa' }];

const dados = (mudancas: Partial<DadosDaCompra> = {}): DadosDaCompra => ({
  produto: 'Geladeira',
  valor: '1.000,00',
  data: '2026-01-15',
  numeroParcelas: 10,
  pessoas: ['Fulano'],
  tipoId: '1',
  categoriaId: '10',
  fatura: '2026-02',
  origemDaFatura: 'calculada',
  ...mudancas,
});

const armazenamento = (inicial: Record<string, string> = {}) => {
  const guardado = { ...inicial };
  return {
    guardado,
    getItem: (chave: string) => guardado[chave] ?? null,
    setItem: (chave: string, valor: string) => {
      guardado[chave] = valor;
    },
  };
};

const MARCO_2026 = 2026 * 12 + 2;

describe('PARCELAS_POSSIVEIS', () => {
  it('vai de 1 a 48', () => {
    expect(PARCELAS_POSSIVEIS[0]).toBe(1);
    expect(PARCELAS_POSSIVEIS.at(-1)).toBe(48);
    expect(PARCELAS_POSSIVEIS).toHaveLength(48);
  });
});

describe('resolverId', () => {
  it('acha pelo código ou pela descrição, sem diferenciar maiúsculas', () => {
    expect(resolverId('2', cartoes)).toBe('2');
    expect(resolverId('NUBANK', cartoes)).toBe('1');
    expect(resolverId('itaú', cartoes)).toBe('2');
  });

  it('sem valor ou sem item igual fica vazio', () => {
    expect(resolverId(undefined, cartoes)).toBe('');
    expect(resolverId('', cartoes)).toBe('');
    expect(resolverId('Inter', cartoes)).toBe('');
  });
});

describe('lerUltima e guardarUltima', () => {
  it('guarda o cartão e a categoria e lê de volta', () => {
    const local = armazenamento();
    guardarUltima(local, '1', '10');
    expect(lerUltima(local)).toEqual({ tipoId: '1', categoriaId: '10' });
  });

  it('sem nada guardado ou com texto quebrado não sugere nada', () => {
    expect(lerUltima(armazenamento())).toEqual({});
    expect(lerUltima(armazenamento({ 'casa.novaTransacao': '{quebrado' }))).toEqual({});
  });

  it('formato errado guardado não sugere nada', () => {
    expect(lerUltima(armazenamento({ 'casa.novaTransacao': '[1, 2]' }))).toEqual({});
    expect(lerUltima(armazenamento({ 'casa.novaTransacao': 'null' }))).toEqual({});
    expect(lerUltima(armazenamento({ 'casa.novaTransacao': '"texto"' }))).toEqual({});
  });

  it('só aproveita os campos que são texto', () => {
    expect(
      lerUltima(armazenamento({ 'casa.novaTransacao': '{"tipoId": 5, "categoriaId": "10", "outro": "x"}' })),
    ).toEqual({
      categoriaId: '10',
    });
  });

  it('armazenamento bloqueado não vira erro', () => {
    const bloqueado = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('cheio');
      },
    };
    expect(lerUltima(bloqueado)).toEqual({});
    expect(() => guardarUltima(bloqueado, '1', '10')).not.toThrow();
  });
});

describe('dadosDaParcela', () => {
  it('preenche o formulário com a compra e acha cartão, categoria e pessoa pelo nome', () => {
    const compra = parcela({ nomePessoa: 'FULANO', categoria: 'casa', nomeCompra: 'Geladeira [CANCELADA 2/10]' });
    expect(dadosDaParcela(compra, ['Fulano', 'Beltrano'], cartoes, categorias, '2026-12-18')).toEqual({
      produto: 'Geladeira',
      valor: '1.000,00',
      data: '2026-01-15',
      numeroParcelas: 10,
      pessoas: ['Fulano'],
      tipoId: '1',
      categoriaId: '10',
      fatura: '2026-02',
      origemDaFatura: 'guardada',
    });
  });

  it('compra sem data fica com a data de hoje', () => {
    expect(dadosDaParcela(parcela({ dataCompra: '' }), [], cartoes, categorias, '2026-12-18').data).toBe('2026-12-18');
  });

  it('pessoa que não está na lista fica com o nome da compra', () => {
    expect(
      dadosDaParcela(parcela({ nomePessoa: 'Sicrano' }), ['Fulano'], cartoes, categorias, '2026-12-18').pessoas,
    ).toEqual(['Sicrano']);
  });
});

describe('dadosDeCompraNova', () => {
  it('começa vazia, na data de hoje, com a pessoa logada e a última categoria', () => {
    expect(
      dadosDeCompraNova({
        pessoa: 'Fulano',
        hoje: '2026-12-18',
        cartaoPadrao: undefined,
        ultima: { tipoId: '2', categoriaId: '10' },
        tiposLancamento: cartoes,
        categorias,
      }),
    ).toEqual({
      produto: '',
      valor: '',
      data: '2026-12-18',
      numeroParcelas: 1,
      pessoas: ['Fulano'],
      tipoId: '2',
      categoriaId: '10',
      fatura: '2027-01',
      origemDaFatura: 'calculada',
    });
  });

  it('já abre com a fatura pelo fechamento do cartão padrão', () => {
    const nova = dadosDeCompraNova({
      pessoa: 'Fulano',
      hoje: '2026-12-27',
      cartaoPadrao: 'Nubank',
      ultima: {},
      tiposLancamento: cartoes,
      categorias,
    });
    expect(nova).toMatchObject({ fatura: '2027-02', origemDaFatura: 'calculada' });
  });

  it('o cartão do filtro da tela vale mais que o último usado', () => {
    const nova = dadosDeCompraNova({
      pessoa: 'Fulano',
      hoje: '2026-12-18',
      cartaoPadrao: 'Nubank',
      ultima: { tipoId: '2' },
      tiposLancamento: cartoes,
      categorias,
    });
    expect(nova.tipoId).toBe('1');
    expect(nova.categoriaId).toBe('');
  });
});

describe('pagasSugeridas', () => {
  it('compra cancelada sugere as pagas da marcação', () => {
    expect(pagasSugeridas(parcela({ nomeCompra: 'Geladeira [CANCELADA 4/10]' }), MARCO_2026)).toBe(4);
  });

  it('compra comum sugere as parcelas já vencidas', () => {
    expect(pagasSugeridas(parcela(), MARCO_2026)).toBe(2);
  });

  it('fica entre 1 e o total menos 1', () => {
    expect(pagasSugeridas(parcela({ primeiraFatura: '2027-01' }), MARCO_2026)).toBe(1);
    expect(pagasSugeridas(parcela({ primeiraFatura: '2020-02' }), MARCO_2026)).toBe(9);
  });
});

describe('podeCancelar e abaDeAbertura', () => {
  it('só compra parcelada ou já cancelada pode ser cancelada', () => {
    expect(podeCancelar(null)).toBe(false);
    expect(podeCancelar(parcela({ numeroTotalParcela: 1 }))).toBe(false);
    expect(podeCancelar(parcela())).toBe(true);
    expect(podeCancelar(parcela({ numeroTotalParcela: 1, nomeCompra: 'X [CANCELADA 1/3]' }))).toBe(true);
  });

  it('abre no cancelamento só quando pedido e possível', () => {
    expect(abaDeAbertura('cancelar', parcela())).toBe('cancelar');
    expect(abaDeAbertura('cancelar', parcela({ numeroTotalParcela: 1 }))).toBe('dados');
    expect(abaDeAbertura('cancelar', null)).toBe('dados');
    expect(abaDeAbertura('dados', parcela())).toBe('dados');
  });
});

describe('erroDosDados', () => {
  it('dados completos não têm erro', () => {
    expect(erroDosDados(dados())).toBeNull();
  });

  it('cobra cada campo obrigatório na ordem do formulário', () => {
    expect(erroDosDados(dados({ produto: '  ' }))).toBe('Informe o produto.');
    expect(erroDosDados(dados({ valor: '' }))).toBe('Informe o valor da compra.');
    expect(erroDosDados(dados({ data: '' }))).toBe('Informe a data da compra.');
    expect(erroDosDados(dados({ tipoId: '' }))).toBe('Selecione o tipo de lançamento (cartão).');
    expect(erroDosDados(dados({ categoriaId: '' }))).toBe('Escolha a categoria da compra.');
    expect(erroDosDados(dados({ pessoas: [] }))).toBe('Selecione ao menos uma pessoa.');
  });

  it('valor negativo (estorno) é aceito', () => {
    expect(erroDosDados(dados({ valor: '-50,00' }))).toBeNull();
  });
});

describe('erroDoCancelamento e erroDaReversao', () => {
  it('cobram o cartão e a categoria', () => {
    expect(erroDaReversao('', '10')).toBe(
      'Não foi possível identificar o cartão desta compra. Ajuste na aba "Dados da compra".',
    );
    expect(erroDaReversao('1', '')).toBe('Escolha a categoria da compra na aba "Dados da compra".');
    expect(erroDaReversao('1', '10')).toBeNull();
    expect(erroDoCancelamento('', '10', null)).toBe(erroDaReversao('', '10'));
  });

  it('estorno precisa de valor', () => {
    expect(erroDoCancelamento('1', '10', { valor: 0, data: '2031-05-24' })).toBe('Informe o valor do estorno.');
    expect(erroDoCancelamento('1', '10', { valor: 50, data: '2031-05-24' })).toBeNull();
    expect(erroDoCancelamento('1', '10', null)).toBeNull();
  });

  it('estorno precisa de data', () => {
    expect(erroDoCancelamento('1', '10', { valor: 50, data: '' })).toBe('Informe a data do estorno.');
  });
});

describe('compraDosDados', () => {
  it('monta a compra para a API, juntando as pessoas', () => {
    expect(compraDosDados(dados({ produto: ' Geladeira ', pessoas: ['Fulano', 'Beltrano'] }), null)).toEqual({
      nomeProduto: 'Geladeira',
      valorProduto: 1000,
      dataCompra: '2026-01-15',
      numeroParcelas: 10,
      nomePessoaCompra: 'Fulano,Beltrano',
      tipoLancamentoId: '1',
      categoriaId: '10',
      primeiraFatura: '2026-02',
    });
  });

  it('compra cancelada mantém a marcação no nome, em maiúsculas', () => {
    const cancelamento = { nomeBase: 'Geladeira', pagas: 2, totalOriginal: 10, valorOriginal: 1000 };
    expect(compraDosDados(dados({ produto: 'geladeira nova' }), cancelamento).nomeProduto).toBe(
      'GELADEIRA NOVA [CANCELADA 2/10 DE 1000,00]',
    );
  });
});

describe('estornoDaParcela', () => {
  it('lança o estorno negativo, à vista, no nome da compra', () => {
    expect(
      estornoDaParcela(parcela({ nomeCompra: 'Geladeira [CANCELADA 2/10]' }), 150, '2026-12-18', '1', '10', '2027-01'),
    ).toEqual({
      nomeProduto: 'ESTORNO Geladeira',
      valorProduto: -150,
      dataCompra: '2026-12-18',
      numeroParcelas: 1,
      nomePessoaCompra: 'Fulano',
      tipoLancamentoId: '1',
      categoriaId: '10',
      primeiraFatura: '2027-01',
    });
  });
});

describe('mensagemDoCancelamento e rotuloDoBotaoDeCancelar', () => {
  it('mensagem no singular e no plural, com ou sem estorno', () => {
    expect(mensagemDoCancelamento(1, false)).toBe('Cancelamento registrado: 1 parcela removida.');
    expect(mensagemDoCancelamento(3, true)).toBe('Cancelamento registrado: 3 parcelas removidas e estorno lançado.');
  });

  it('botão lança só o estorno quando as pagas não mudaram', () => {
    const cancelamento = { nomeBase: 'X', pagas: 2, totalOriginal: 10, valorOriginal: null };
    expect(rotuloDoBotaoDeCancelar(cancelamento, 2, 8)).toBe('Lançar estorno');
    expect(rotuloDoBotaoDeCancelar(cancelamento, 3, 7)).toBe('Cancelar 7 parcelas');
    expect(rotuloDoBotaoDeCancelar(null, 9, 1)).toBe('Cancelar 1 parcela');
  });
});

describe('indiceDoMes', () => {
  it('conta os meses desde o ano zero, virando o ano', () => {
    expect(indiceDoMes(new Date(2026, 11, 31))).toBe(2026 * 12 + 11);
    expect(indiceDoMes(new Date(2027, 0, 1))).toBe(2026 * 12 + 12);
  });
});

describe('dialogoLargo', () => {
  it('é largo na compra nova com simulação', () => {
    expect(dialogoLargo({ edicao: false, temSimulacao: true, aba: 'dados' })).toBe(true);
  });

  it('é largo na aba de cancelar, mesmo editando', () => {
    expect(dialogoLargo({ edicao: true, temSimulacao: false, aba: 'cancelar' })).toBe(true);
  });

  it('é estreito na edição dos dados e na compra nova sem simulação', () => {
    expect(dialogoLargo({ edicao: true, temSimulacao: true, aba: 'dados' })).toBe(false);
    expect(dialogoLargo({ edicao: false, temSimulacao: false, aba: 'dados' })).toBe(false);
  });
});

describe('mudarDados', () => {
  const emDezembro = dados({ data: '2026-12-24', fatura: '2027-01' });

  it('mudar a data ou o cartão recalcula a fatura, mesmo a escolhida ou a guardada', () => {
    for (const origemDaFatura of ['calculada', 'escolhida', 'guardada'] as const) {
      const antes = { ...emDezembro, fatura: '2026-12', origemDaFatura };
      expect(mudarDados(antes, 'data', '2026-12-27', cartoes)).toMatchObject({
        data: '2026-12-27',
        fatura: '2027-02',
        origemDaFatura: 'calculada',
      });
      expect(mudarDados(antes, 'tipoId', '2', cartoes)).toMatchObject({
        tipoId: '2',
        fatura: '2027-01',
        origemDaFatura: 'calculada',
      });
    }
  });

  it('escolher a fatura marca a origem', () => {
    expect(mudarDados(emDezembro, 'fatura', '2027-03', cartoes)).toMatchObject({
      fatura: '2027-03',
      origemDaFatura: 'escolhida',
    });
  });

  it('os outros campos não mexem na fatura', () => {
    const guardada = dados({ data: '2026-12-27', fatura: '2027-01', origemDaFatura: 'guardada' });
    const mudadas = [
      mudarDados(guardada, 'produto', 'TV', cartoes),
      mudarDados(guardada, 'valor', '10,00', cartoes),
      mudarDados(guardada, 'categoriaId', '11', cartoes),
      mudarDados(guardada, 'pessoas', ['Beltrano'], cartoes),
      mudarDados(guardada, 'numeroParcelas', 3, cartoes),
    ];
    for (const mudada of mudadas) expect(mudada).toMatchObject({ fatura: '2027-01', origemDaFatura: 'guardada' });
  });

  it('repetir o mesmo cartão ou a mesma data não recalcula', () => {
    const guardada = dados({ data: '2026-12-27', fatura: '2027-01', origemDaFatura: 'guardada' });
    expect(mudarDados(guardada, 'tipoId', '1', cartoes)).toEqual(guardada);
    expect(mudarDados(guardada, 'data', '2026-12-27', cartoes)).toEqual(guardada);
  });

  it('apagar a data mantém a fatura até a nova data ser digitada', () => {
    const semData = mudarDados(emDezembro, 'data', '', cartoes);
    expect(semData).toMatchObject({ data: '', fatura: '2027-01' });
    expect(mudarDados(semData, 'data', '2026-12-27', cartoes).fatura).toBe('2027-02');
  });
});

describe('ajudaDaFatura', () => {
  it('diz de onde a fatura veio', () => {
    const [comFechamento, semFechamento] = cartoes;
    const semVencimento = { diaFechamento: 25, diaVencimento: null };
    expect(ajudaDaFatura('calculada', comFechamento)).toBe('Pelo fechamento no dia 25');
    expect(ajudaDaFatura('calculada', semFechamento)).toBe('Mês seguinte: cartão sem fechamento');
    expect(ajudaDaFatura('calculada', semVencimento)).toBe('Mês seguinte: cartão sem vencimento');
    expect(ajudaDaFatura('calculada', undefined)).toBe('Escolha o cartão para calcular a fatura');
    expect(ajudaDaFatura('escolhida', comFechamento)).toBe('Escolhida por você');
    expect(ajudaDaFatura('guardada', comFechamento)).toBe('Fatura em que a compra já está');
  });
});

describe('mensagemDeSalvo', () => {
  it('diz em que fatura a compra ficou', () => {
    expect(mensagemDeSalvo('nova', '2027-02')).toBe('Transação cadastrada na fatura de fevereiro de 2027.');
    expect(mensagemDeSalvo('edicao', '2027-02')).toBe('Transação atualizada, na fatura de fevereiro de 2027.');
  });
});
