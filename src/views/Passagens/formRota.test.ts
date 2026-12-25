import { describe, expect, it } from 'vitest';
import {
  VAZIO,
  combinacoesDoPeriodo,
  completo,
  descreverCombinacoes,
  doRota,
  errosDoForm,
  incluirData,
  ordenarDiasDaSemana,
  paraInput,
  podeIncluirData,
  podeTirarData,
  quantidadesDePassageiros,
  tirarData,
  trocarData,
  type Form,
  type LinhaData,
} from './formRota';
import type { RotaPassagem } from '../../types/passagens';

const form = (campos: Partial<Form> = {}): Form => ({ ...VAZIO, ...campos });
const janela = (campos: Partial<Form> = {}): Form => form({ modo: 'janela', ...campos });

const rota = (campos: Partial<RotaPassagem> = {}): RotaPassagem => ({
  id: 1,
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
  adultos: 2,
  criancas: 1,
  bebesAssento: 0,
  bebesColo: 1,
  vencida: false,
  primeiraIda: '2027-01-10',
  trintaDias: null,
  validadeMinutos: 1440,
  ...campos,
});

describe('errosDoForm', () => {
  it('formulário em branco não tem erro', () => {
    expect(errosDoForm(VAZIO)).toEqual({});
  });

  it('preço-alvo: vazio passa, inteiro passa, zero, texto e centavos dão erro', () => {
    expect(errosDoForm(form({ precoAlvo: '1.500' }))).toEqual({});
    expect(errosDoForm(form({ precoAlvo: '0' })).precoAlvo).toBe('Valor inválido. Ex.: 1.500');
    expect(errosDoForm(form({ precoAlvo: 'abc' })).precoAlvo).toBe('Valor inválido. Ex.: 1.500');
    expect(errosDoForm(form({ precoAlvo: '1.500,50' })).precoAlvo).toBe(
      'Sem centavos: o alerta compara reais inteiros',
    );
  });

  it('queda: de 1 a 90, vazio passa', () => {
    expect(errosDoForm(form({ quedaPct: '' }))).toEqual({});
    expect(errosDoForm(form({ quedaPct: '1' }))).toEqual({});
    expect(errosDoForm(form({ quedaPct: '90' }))).toEqual({});
    for (const v of ['0', '91', '-5', '2,5', 'x']) {
      expect(errosDoForm(form({ quedaPct: v })).quedaPct, v).toBe('Número inteiro de 1 a 90');
    }
  });

  it('datas fixas não validam passo nem duração', () => {
    expect(errosDoForm(form({ passoDias: '0', duracaoMin: 'x', duracaoMax: '0' }))).toEqual({});
  });

  it('janela: passo precisa ser 1 ou mais', () => {
    expect(errosDoForm(janela({ passoDias: '0' })).passoDias).toBe('Número inteiro, 1 ou mais');
    expect(errosDoForm(janela({ passoDias: 'a' })).passoDias).toBe('Número inteiro, 1 ou mais');
    expect(errosDoForm(janela({ passoDias: '' }))).toEqual({});
  });

  it('janela de ida e volta: duração mínima e máxima', () => {
    expect(errosDoForm(janela({ duracaoMin: '0' }))).toEqual({ duracaoMin: 'Número inteiro, 1 ou mais' });
    expect(errosDoForm(janela({ duracaoMax: 'x' }))).toEqual({ duracaoMax: 'Número inteiro, 1 ou mais' });
    expect(errosDoForm(janela({ duracaoMin: '8', duracaoMax: '7' }))).toEqual({ duracaoMax: 'Menor que o mínimo' });
    expect(errosDoForm(janela({ duracaoMin: '7', duracaoMax: '7' }))).toEqual({});
  });

  it('mínimo inválido não acusa também "menor que o mínimo"', () => {
    expect(errosDoForm(janela({ duracaoMin: 'x', duracaoMax: '3' }))).toEqual({
      duracaoMin: 'Número inteiro, 1 ou mais',
    });
  });

  it('janela só ida ignora a duração', () => {
    expect(errosDoForm(janela({ somenteIda: true, duracaoMin: '0', duracaoMax: '0' }))).toEqual({});
  });
});

describe('paraInput', () => {
  it('limpa o nome e lê os aeroportos com vírgula, espaço, ponto e vírgula ou barra, em maiúsculas', () => {
    const i = paraInput(form({ nome: '  Férias  ', origem: 'for', destino: ' gru, cgh;vcp / sdu ' }));
    expect(i.nome).toBe('Férias');
    expect(i.origem).toEqual(['FOR']);
    expect(i.destino).toEqual(['GRU', 'CGH', 'VCP', 'SDU']);
  });

  it('datas fixas: tira as linhas sem ida e a volta vazia vira só ida', () => {
    const i = paraInput(
      form({
        datas: [
          { ida: '2027-01-10', volta: '2027-01-20' },
          { ida: '', volta: '2027-02-01' },
          { ida: '2027-03-01', volta: '' },
        ],
      }),
    );
    expect(i.datas).toEqual([
      { ida: '2027-01-10', volta: '2027-01-20' },
      { ida: '2027-03-01', volta: null },
    ]);
    expect(i.janela).toBeNull();
  });

  it('datas fixas só ida descartam a volta digitada', () => {
    const i = paraInput(form({ somenteIda: true, datas: [{ ida: '2027-01-10', volta: '2027-01-20' }] }));
    expect(i.datas).toEqual([{ ida: '2027-01-10', volta: null }]);
  });

  it('janela de ida e volta com dias da semana', () => {
    const i = paraInput(
      janela({
        inicio: '2027-01-01',
        fim: '2027-01-31',
        passoDias: '2',
        duracaoMin: '5',
        duracaoMax: '9',
        diasSemana: [4],
      }),
    );
    expect(i.datas).toBeNull();
    expect(i.janela).toEqual({
      inicio: '2027-01-01',
      fim: '2027-01-31',
      passoDias: 2,
      duracao: [5, 9],
      diasSemana: [4],
    });
  });

  it('janela só ida, sem dias da semana e com números vazios usa os padrões', () => {
    const i = paraInput(janela({ somenteIda: true, passoDias: '', diasSemana: [] }));
    expect(i.janela).toEqual({ inicio: '', fim: '', passoDias: 1, duracao: undefined, diasSemana: undefined });
    expect(paraInput(janela({ duracaoMin: '', duracaoMax: '' })).janela?.duracao).toEqual([1, 1]);
  });

  it('preço, escalas, queda e passageiros', () => {
    expect(paraInput(form({ precoAlvo: '1.500', maxEscalas: '0' }))).toMatchObject({ precoAlvo: 1500, maxEscalas: 0 });
    expect(paraInput(form({ precoAlvo: '', maxEscalas: 'qualquer' }))).toMatchObject({
      precoAlvo: null,
      maxEscalas: null,
    });
    expect(paraInput(form({ quedaPct: '', adultos: '' }))).toMatchObject({ quedaPct: 25, adultos: 1 });
    expect(paraInput(form({ adultos: '3', criancas: '2', bebesAssento: '1', bebesColo: '1' }))).toMatchObject({
      adultos: 3,
      criancas: 2,
      bebesAssento: 1,
      bebesColo: 1,
    });
  });
});

describe('doRota', () => {
  it('rota de datas fixas volta para o formulário (volta nula vira campo vazio)', () => {
    const f = doRota(
      rota({
        datas: [
          { ida: '2027-01-10', volta: null },
          { ida: '2027-02-10', volta: '2027-02-20' },
        ],
        precoAlvo: 1500,
        maxEscalas: null,
      }),
    );
    expect(f).toMatchObject({
      nome: 'Férias',
      origem: 'FOR',
      destino: 'GRU, CGH',
      modo: 'datas',
      datas: [
        { ida: '2027-01-10', volta: '' },
        { ida: '2027-02-10', volta: '2027-02-20' },
      ],
      precoAlvo: '1500',
      maxEscalas: 'qualquer',
      adultos: '2',
      criancas: '1',
      bebesColo: '1',
      bebesAssento: '0',
      // campos da janela ficam nos padrões
      inicio: '',
      passoDias: '1',
      duracaoMin: '5',
      duracaoMax: '7',
      diasSemana: [],
    });
  });

  it('rota sem datas abre com uma linha vazia', () => {
    expect(doRota(rota()).datas).toEqual([{ ida: '', volta: '' }]);
  });

  it('rota com janela abre no modo janela com os valores dela', () => {
    const f = doRota(
      rota({ janela: { inicio: '2027-01-01', fim: '2027-01-31', passoDias: 3, duracao: [4, 6], diasSemana: [5, 6] } }),
    );
    expect(f).toMatchObject({
      modo: 'janela',
      inicio: '2027-01-01',
      fim: '2027-01-31',
      passoDias: '3',
      duracaoMin: '4',
      duracaoMax: '6',
      diasSemana: [5, 6],
    });
  });

  it('preço com decimal usa vírgula e é lido de volta igual', () => {
    const f = doRota(rota({ precoAlvo: 1500.5 }));
    expect(f.precoAlvo).toBe('1500,5');
    expect(paraInput(f).precoAlvo).toBe(1500.5);
  });

  it('ida e volta: a rota salva volta ao mesmo input', () => {
    const r = rota({
      datas: [{ ida: '2027-01-10', volta: '2027-01-20' }],
      precoAlvo: 1200,
      maxEscalas: 0,
      quedaPct: 30,
    });
    const { id: _id, somenteIda: _s, vencida: _v, primeiraIda: _p, trintaDias: _t, validadeMinutos: _m, ...input } = r;
    expect(paraInput(doRota(r))).toEqual(input);
  });
});

describe('janela com fim antes do início', () => {
  const janela = (inicio: string, fim: string) => form({ modo: 'janela', inicio, fim });

  it('dá erro no fim; mesmo dia, ordem certa ou campo vazio passam', () => {
    expect(errosDoForm(janela('2027-03-10', '2027-03-09')).fim).toBe('Antes do início');
    expect(errosDoForm(janela('2027-03-10', '2027-03-10')).fim).toBeUndefined();
    expect(errosDoForm(janela('2027-03-10', '2027-04-01')).fim).toBeUndefined();
    expect(errosDoForm(janela('', '2027-03-09')).fim).toBeUndefined();
  });

  it('no modo por datas a janela não conta', () => {
    expect(errosDoForm(form({ modo: 'datas', inicio: '2027-03-10', fim: '2027-03-09' })).fim).toBeUndefined();
  });
});

describe('completo', () => {
  const cheio = form({ nome: 'Férias', origem: 'GRU', destino: 'LIS', datas: [{ ida: '2027-03-10', volta: '' }] });

  it('com nome, aeroportos e uma data de ida está completo', () => {
    expect(completo(cheio)).toBe(true);
  });

  it('nome, origem ou destino vazios (ou só espaços e vírgulas) não estão completos', () => {
    expect(completo({ ...cheio, nome: '  ' })).toBe(false);
    expect(completo({ ...cheio, origem: '' })).toBe(false);
    expect(completo({ ...cheio, destino: ' , ' })).toBe(false);
  });

  it('por datas precisa de ao menos uma linha com ida', () => {
    expect(completo({ ...cheio, datas: [{ ida: '', volta: '2027-03-20' }] })).toBe(false);
    expect(
      completo({
        ...cheio,
        datas: [
          { ida: '', volta: '' },
          { ida: '2027-04-01', volta: '' },
        ],
      }),
    ).toBe(true);
  });

  it('por janela precisa de início e fim', () => {
    const janela = { ...cheio, modo: 'janela' as const, datas: [{ ida: '', volta: '' }] };
    expect(completo({ ...janela, inicio: '2027-03-10', fim: '2027-03-20' })).toBe(true);
    expect(completo({ ...janela, inicio: '2027-03-10', fim: '' })).toBe(false);
    expect(completo({ ...janela, inicio: '', fim: '2027-03-20' })).toBe(false);
  });
});

describe('datas fixas', () => {
  const datas: LinhaData[] = [
    { ida: '2027-09-01', volta: '2027-09-10' },
    { ida: '2027-10-01', volta: '' },
  ];

  it('trocar muda só o campo da linha escolhida', () => {
    expect(trocarData(datas, 1, 'volta', '2027-10-15')).toEqual([
      { ida: '2027-09-01', volta: '2027-09-10' },
      { ida: '2027-10-01', volta: '2027-10-15' },
    ]);
    expect(datas[1].volta).toBe('');
  });

  it('tirar remove só a linha escolhida', () => {
    expect(tirarData(datas, 0)).toEqual([{ ida: '2027-10-01', volta: '' }]);
    expect(datas).toHaveLength(2);
  });

  it('incluir põe uma linha vazia no fim', () => {
    expect(incluirData(datas)).toEqual([...datas, { ida: '', volta: '' }]);
  });

  it('a última linha não pode ser tirada', () => {
    expect(podeTirarData([{ ida: '', volta: '' }])).toBe(false);
    expect(podeTirarData(datas)).toBe(true);
  });

  it('até 20 linhas de datas', () => {
    const vinte = Array.from({ length: 20 }, () => ({ ida: '', volta: '' }));
    expect(podeIncluirData(vinte.slice(1))).toBe(true);
    expect(podeIncluirData(vinte)).toBe(false);
  });
});

describe('ordenarDiasDaSemana', () => {
  it('do primeiro ao último dia, sem mudar a lista recebida', () => {
    const escolhidos = [4, 0, 2];
    expect(ordenarDiasDaSemana(escolhidos)).toEqual([0, 2, 4]);
    expect(escolhidos).toEqual([4, 0, 2]);
  });

  it('nenhum dia fica vazio', () => {
    expect(ordenarDiasDaSemana([])).toEqual([]);
  });
});

describe('quantidadesDePassageiros', () => {
  it('do mínimo até 9', () => {
    expect(quantidadesDePassageiros(1)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
    expect(quantidadesDePassageiros(0)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });
});

describe('combinacoesDoPeriodo', () => {
  const HOJE = '2026-12-24';
  const periodo = (campos: Partial<Form> = {}) =>
    janela({ origem: 'FOR', destino: 'GRU', somenteIda: true, inicio: '2027-01-01', fim: '2027-01-10', ...campos });
  const total = (campos: Partial<Form> = {}) => combinacoesDoPeriodo(periodo(campos), HOJE);

  it('conta as idas, incluindo o primeiro e o último dia', () => {
    expect(total()).toBe(10);
    expect(total({ fim: '2027-01-01' })).toBe(1);
  });

  it('multiplica pelos aeroportos, sem contar o repetido, e pelas durações', () => {
    expect(total({ origem: 'FOR, for', destino: 'GRU CGH' })).toBe(20);
    expect(total({ somenteIda: false, duracaoMin: '5', duracaoMax: '7' })).toBe(30);
  });

  it('respeita o intervalo entre idas e os dias da semana', () => {
    expect(total({ passoDias: '3' })).toBe(4);
    expect(total({ passoDias: '' })).toBe(10);
    expect(total({ diasSemana: [4, 6] })).toBe(4);
  });

  it('só conta de amanhã em diante, mas o intervalo parte do início', () => {
    expect(total({ inicio: '2026-12-20', fim: '2026-12-26' })).toBe(2);
    expect(total({ inicio: '2026-12-23', fim: '2026-12-26', passoDias: '3' })).toBe(1);
    expect(total({ inicio: '2026-12-20', fim: '2026-12-24' })).toBe(0);
  });

  it('formulário pela metade ou com erro não conta', () => {
    for (const campos of [
      { inicio: '' },
      { fim: '' },
      { origem: '' },
      { destino: ' ' },
      { fim: '2026-12-31' },
      { passoDias: '0' },
      { passoDias: 'x' },
      { somenteIda: false, duracaoMin: '9', duracaoMax: '7' },
    ]) {
      expect(total(campos), JSON.stringify(campos)).toBeNull();
    }
    expect(combinacoesDoPeriodo(form({ origem: 'FOR', destino: 'GRU' }), HOJE)).toBeNull();
  });

  it('duração apagada no meio da digitação não vira conta negativa nem zero', () => {
    const comVolta = (duracaoMin: string, duracaoMax: string) => total({ somenteIda: false, duracaoMin, duracaoMax });
    expect(comVolta('5', '')).toBeNull();
    expect(comVolta('2', '')).toBeNull();
    expect(comVolta('1', '')).toBe(10);
    expect(comVolta('', '7')).toBe(70);
    expect(comVolta('', '')).toBe(10);
  });

  it('ano digitado pela metade não percorre séculos', () => {
    expect(total({ inicio: '0002-01-01' })).toBeNull();
    expect(total({ inicio: '2027-01-01', fim: '2028-01-02' })).toBe(367);
    expect(total({ inicio: '2027-01-01', fim: '2028-01-03' })).toBeNull();
  });
});

describe('descreverCombinacoes', () => {
  const robo = { buscasPorRodada: 30 };

  it('acima do limite, diz quantas o robô sorteia por rodada', () => {
    expect(descreverCombinacoes(31, robo)).toBe('31 combinações; o robô sorteia 30 delas em cada rodada.');
    expect(descreverCombinacoes(1200, { buscasPorRodada: 20 })).toBe(
      '1.200 combinações; o robô sorteia 20 delas em cada rodada.',
    );
  });

  it('quando cabe numa rodada', () => {
    expect(descreverCombinacoes(30, robo)).toBe('30 combinações; o robô busca todas em cada rodada.');
    expect(descreverCombinacoes(1, robo)).toBe('1 combinação; o robô busca em toda rodada.');
  });

  it('sem os dados do robô diz só quantas são, e nenhuma quando não cabe', () => {
    expect(descreverCombinacoes(12, null)).toBe('12 combinações.');
    expect(descreverCombinacoes(0, robo)).toBe('Nenhuma ida de amanhã em diante cabe neste período.');
  });
});
