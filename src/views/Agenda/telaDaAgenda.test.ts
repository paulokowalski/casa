import { describe, expect, it } from 'vitest';
import {
  anoEMesDe,
  compromissoVazio,
  dataDoNovoCompromisso,
  direcaoDoArraste,
  mensagemDaExclusao,
  paraEditar,
  semOsOcultos,
} from './telaDaAgenda';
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
});

describe('anoEMesDe', () => {
  it('o ano e o mês de 0 a 11 da data olhada', () => {
    expect(anoEMesDe('2026-12-19')).toEqual({ ano: 2026, mes: 11 });
    expect(anoEMesDe('2027-01-01')).toEqual({ ano: 2027, mes: 0 });
  });
});
