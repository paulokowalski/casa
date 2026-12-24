import { describe, expect, it } from 'vitest';
import {
  alvoDaExclusao,
  anoEMesDe,
  compromissoVazio,
  dataDepoisDeSalvar,
  dataDoNovoCompromisso,
  direcaoDoArraste,
  itensDaTela,
  mensagemDaExclusao,
  paraEditar,
  periodoDaBusca,
  resumoParaTras,
  semOsOcultos,
  separarAlvo,
} from './telaDaAgenda';
import { diasDaVisao } from './calendario';
import { itemAgenda } from '../../test/fabricas';

describe('compromissoVazio', () => {
  it('só com a data, avisando no dia e sem repetir', () => {
    expect(compromissoVazio('2026-12-19')).toEqual({
      titulo: '',
      data: '2026-12-19',
      hora: null,
      local: null,
      observacao: null,
      alerta: 'NO_DIA',
      dataFim: null,
      repeticao: 'NAO',
      repetirAte: null,
    });
  });
});

describe('dataDoNovoCompromisso', () => {
  it('olhando o passado o novo vai para hoje; senão para o dia olhado', () => {
    expect(dataDoNovoCompromisso('2026-11-30', '2026-12-19')).toBe('2026-12-19');
    expect(dataDoNovoCompromisso('2026-12-19', '2026-12-19')).toBe('2026-12-19');
    expect(dataDoNovoCompromisso('2027-01-05', '2026-12-19')).toBe('2027-01-05');
  });
});

describe('paraEditar', () => {
  it('leva os campos do compromisso, com a hora sem segundos e o detalhe como observação', () => {
    const c = itemAgenda({
      titulo: 'Dentista',
      data: '2026-12-20',
      hora: '14:30:00',
      local: 'Clínica',
      detalhe: 'Levar exame',
      alerta: 'NA_VESPERA',
      dataFim: null,
      repeticao: 'SEMANAL',
      repetirAte: '2027-03-01',
    });
    expect(paraEditar(c)).toEqual({
      titulo: 'Dentista',
      data: '2026-12-20',
      hora: '14:30',
      local: 'Clínica',
      observacao: 'Levar exame',
      alerta: 'NA_VESPERA',
      dataFim: null,
      repeticao: 'SEMANAL',
      repetirAte: '2027-03-01',
    });
  });

  it('sem alerta, repetição ou fim da repetição usa os padrões', () => {
    const c = itemAgenda({ hora: null, alerta: null, repeticao: null, repetirAte: undefined });
    expect(paraEditar(c)).toMatchObject({ hora: null, alerta: 'NO_DIA', repeticao: 'NAO', repetirAte: null });
  });
});

describe('mensagemDaExclusao', () => {
  it('compromisso de um dia diz a data por extenso', () => {
    expect(mensagemDaExclusao(itemAgenda({ titulo: 'Dentista', data: '2026-12-20' }))).toMatch(
      /^"Dentista" de .+ excluído\.$/,
    );
  });

  it('período diz do primeiro ao último dia', () => {
    const texto = mensagemDaExclusao(itemAgenda({ titulo: 'Férias', data: '2026-12-20', dataFim: '2027-01-05' }));
    expect(texto).toMatch(/^"Férias" de .+ a .+ excluído\.$/);
  });

  it('o que se repete diz que são todas as datas', () => {
    expect(mensagemDaExclusao(itemAgenda({ titulo: 'Aula', repeticao: 'SEMANAL' }))).toBe(
      '"Aula" (todas as datas) excluído.',
    );
  });

  it('pulando uma data do que se repete diz só ela', () => {
    const aula = itemAgenda({ titulo: 'Aula', data: '2026-12-24', repeticao: 'SEMANAL' });
    expect(mensagemDaExclusao(aula, 'SO_ESTA_DATA')).toBe('"Aula" de Quinta-feira, 24 de dezembro excluído.');
  });
});

describe('direcaoDoArraste', () => {
  it('para a esquerda vai para o próximo e para a direita volta', () => {
    expect(direcaoDoArraste({ x: 200, y: 100 }, { x: 100, y: 110 })).toBe(1);
    expect(direcaoDoArraste({ x: 100, y: 100 }, { x: 200, y: 90 })).toBe(-1);
  });

  it('arraste curto não troca', () => {
    expect(direcaoDoArraste({ x: 100, y: 100 }, { x: 141, y: 100 })).toBeNull();
    expect(direcaoDoArraste({ x: 100, y: 100 }, { x: 160, y: 100 })).toBe(-1);
  });

  it('gesto mais vertical que horizontal é rolagem, não troca', () => {
    expect(direcaoDoArraste({ x: 100, y: 100 }, { x: 200, y: 160 })).toBeNull();
  });
});

describe('semOsOcultos', () => {
  it('tira os compromissos que estão sendo excluídos e mantém os outros itens', () => {
    const itens = [
      itemAgenda({ chave: 'a', compromissoId: 'c1' }),
      itemAgenda({ chave: 'b', compromissoId: 'c2' }),
      itemAgenda({ chave: 'conta', compromissoId: null }),
    ];
    expect(semOsOcultos(itens, new Set(['c1'])).map((i) => i.chave)).toEqual(['b', 'conta']);
    expect(semOsOcultos(itens, new Set())).toHaveLength(3);
  });

  it('pulando uma data tira só ela, e excluindo tudo tira todas', () => {
    const aula = (data: string) => itemAgenda({ chave: data, compromissoId: 'c1', data, repeticao: 'SEMANAL' });
    const outro = itemAgenda({ chave: 'outro', compromissoId: 'c2', data: '2026-12-24' });
    const itens = [aula('2026-12-17'), aula('2026-12-24'), outro];
    const restam = (alvo: string) => semOsOcultos(itens, new Set([alvo])).map((i) => i.chave);
    expect(restam(alvoDaExclusao('c1', '2026-12-24'))).toEqual(['2026-12-17', 'outro']);
    expect(restam(alvoDaExclusao('c1'))).toEqual(['outro']);
  });
});

describe('separarAlvo', () => {
  it('devolve o compromisso e a data, ou só o compromisso', () => {
    expect(separarAlvo(alvoDaExclusao('c1', '2026-12-24'))).toEqual({ id: 'c1', data: '2026-12-24' });
    expect(separarAlvo(alvoDaExclusao('c1'))).toEqual({ id: 'c1', data: null });
  });
});

describe('periodoDaBusca', () => {
  const hoje = '2026-12-10';
  const busca = (visao: 'mes' | 'semana' | 'programacao', ref: string) =>
    periodoDaBusca(visao, diasDaVisao(visao, ref), hoje);

  it('a programação que inclui hoje busca também os 30 dias para trás', () => {
    expect(busca('programacao', hoje)).toEqual({ de: '2026-11-10', ate: '2027-01-08' });
    expect(busca('programacao', '2026-12-03')).toEqual({ de: '2026-11-10', ate: '2027-01-01' });
  });

  it('a programação sem hoje, o mês e a semana buscam só o que mostram', () => {
    expect(busca('programacao', '2026-12-11').de).toBe('2026-12-11');
    expect(busca('programacao', '2026-11-10').de).toBe('2026-11-10');
    expect(busca('semana', hoje)).toEqual({ de: '2026-12-06', ate: '2026-12-12' });
    expect(busca('mes', hoje)).toEqual({ de: '2026-11-29', ate: '2027-01-09' });
  });
});

describe('itensDaTela', () => {
  const hoje = '2026-12-10';
  const itens = [
    itemAgenda({ chave: 'pendente', data: '2026-12-03' }),
    itemAgenda({ chave: 'conta-antiga', data: '2026-12-05', tipo: 'CONTA', compromissoId: null }),
    itemAgenda({ chave: 'atravessa', data: '2026-12-08', dataFim: '2026-12-12' }),
    itemAgenda({ chave: 'depois', data: '2026-12-20' }),
    itemAgenda({ chave: 'fora', data: '2027-03-01' }),
  ];
  const chaves = (visao: 'mes' | 'programacao', ref: string) => {
    const tela = itensDaTela(itens, visao, diasDaVisao(visao, ref), hoje);
    return { doPeriodo: tela.doPeriodo.map((i) => i.chave), paraTras: tela.paraTras.map((i) => i.chave) };
  };

  it('separa o que é do período do que ficou para trás', () => {
    expect(chaves('programacao', hoje)).toEqual({ doPeriodo: ['atravessa', 'depois'], paraTras: ['pendente'] });
  });

  it('o que já está no período não se repete para trás', () => {
    expect(chaves('programacao', '2026-12-03')).toEqual({
      doPeriodo: ['pendente', 'conta-antiga', 'atravessa', 'depois'],
      paraTras: [],
    });
  });

  it('no mês ou longe de hoje não há para trás', () => {
    expect(chaves('mes', hoje).paraTras).toEqual([]);
    expect(chaves('programacao', '2026-12-15')).toEqual({ doPeriodo: ['depois'], paraTras: [] });
  });
});

describe('resumoParaTras', () => {
  it('diz o dia ou o período e há quanto tempo', () => {
    expect(resumoParaTras(itemAgenda({ data: '2026-12-03' }), '2026-12-10')).toBe('03/12 · há 7 dias');
    expect(resumoParaTras(itemAgenda({ data: '2026-12-01', dataFim: '2026-12-05' }), '2026-12-10')).toBe(
      '01/12 a 05/12 (5 dias) · terminou há 5 dias',
    );
  });
});

describe('dataDepoisDeSalvar', () => {
  const olhada = '2027-01-15';
  const semanal = itemAgenda({ data: '2026-09-03', repeticao: 'SEMANAL' });

  it('editar o que se repete continua onde estava', () => {
    expect(dataDepoisDeSalvar(true, semanal, olhada)).toBe(olhada);
  });

  it('o novo e o de um dia só vão para a data salva', () => {
    expect(dataDepoisDeSalvar(false, semanal, olhada)).toBe('2026-09-03');
    expect(dataDepoisDeSalvar(true, itemAgenda({ data: '2027-03-15' }), olhada)).toBe('2027-03-15');
  });
});

describe('anoEMesDe', () => {
  it('o ano e o mês de 0 a 11 da data olhada', () => {
    expect(anoEMesDe('2026-12-19')).toEqual({ ano: 2026, mes: 11 });
    expect(anoEMesDe('2027-01-01')).toEqual({ ano: 2027, mes: 0 });
  });
});
