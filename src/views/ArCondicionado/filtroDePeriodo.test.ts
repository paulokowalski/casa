import { describe, expect, it } from 'vitest';
import {
  atalhoDoPeriodo,
  datasDoPeriodo,
  ehUmDia,
  ehMes,
  erroDoPeriodo,
  mesAte,
  mesVizinho,
  periodoAnterior,
  semLeiturasNoPeriodo,
  textoDoPeriodo,
  ultimosDias,
} from './filtroDePeriodo';

const HOJE = '2026-12-22';

describe('ultimosDias', () => {
  it('conta hoje e os dias anteriores', () => {
    expect(ultimosDias(1, HOJE)).toEqual({ de: HOJE, ate: HOJE });
    expect(ultimosDias(3, HOJE)).toEqual({ de: '2026-12-20', ate: HOJE });
    expect(ultimosDias(10, HOJE)).toEqual({ de: '2026-12-13', ate: HOJE });
  });

  it('atravessa a virada do ano', () => {
    expect(ultimosDias(5, '2027-01-02')).toEqual({ de: '2026-12-29', ate: '2027-01-02' });
  });
});

describe('ehUmDia', () => {
  it('só quando começa e termina na mesma data', () => {
    expect(ehUmDia({ de: HOJE, ate: HOJE })).toBe(true);
    expect(ehUmDia(ultimosDias(3, HOJE))).toBe(false);
  });
});

describe('atalhoDoPeriodo', () => {
  it('reconhece o atalho igual ao período, mesmo com as datas digitadas', () => {
    expect(atalhoDoPeriodo({ de: HOJE, ate: HOJE }, HOJE)).toBe(1);
    expect(atalhoDoPeriodo({ de: '2026-12-18', ate: HOJE }, HOJE)).toBe(5);
  });

  it('outro período não marca atalho nenhum', () => {
    expect(atalhoDoPeriodo({ de: '2026-12-19', ate: HOJE }, HOJE)).toBeNull();
    expect(atalhoDoPeriodo({ de: '2026-12-19', ate: '2026-12-21' }, HOJE)).toBeNull();
    expect(atalhoDoPeriodo({ de: '2026-11-01', ate: '2026-11-30' }, HOJE)).toBeNull();
  });

  it('do dia 1 até hoje marca este mês', () => {
    expect(atalhoDoPeriodo({ de: '2026-12-01', ate: HOJE }, HOJE)).toBe('mes');
  });

  it('nos primeiros dias do mês, quando os dois são o mesmo período, marca o atalho de dias', () => {
    expect(atalhoDoPeriodo(mesAte('2026-12-01'), '2026-12-01')).toBe(1);
    expect(atalhoDoPeriodo(mesAte('2026-12-03'), '2026-12-03')).toBe(3);
  });
});

describe('ehMes', () => {
  it('reconhece o mês até hoje e um mês inteiro, inclusive fevereiro', () => {
    expect(ehMes({ de: '2026-12-01', ate: HOJE }, HOJE)).toBe(true);
    expect(ehMes({ de: '2026-11-01', ate: '2026-11-30' }, HOJE)).toBe(true);
    expect(ehMes({ de: '2028-02-01', ate: '2028-02-29' }, '2028-03-10')).toBe(true);
  });

  it('pedaço de mês, dois meses e o dia 1 sozinho não são um mês', () => {
    expect(ehMes({ de: '2026-12-01', ate: '2026-12-21' }, HOJE)).toBe(false);
    expect(ehMes({ de: '2026-12-02', ate: HOJE }, HOJE)).toBe(false);
    expect(ehMes({ de: '2026-10-01', ate: '2026-11-30' }, HOJE)).toBe(false);
    expect(ehMes({ de: '2026-12-01', ate: '2026-12-01' }, '2026-12-01')).toBe(false);
  });
});

describe('mesVizinho', () => {
  it('volta para o mês anterior inteiro, também na virada do ano', () => {
    expect(mesVizinho(mesAte(HOJE), -1, HOJE)).toEqual({ de: '2026-11-01', ate: '2026-11-30' });
    expect(mesVizinho(mesAte('2027-01-15'), -1, '2027-01-15')).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
  });

  it('avança para o mês seguinte e o mês atual para em hoje', () => {
    expect(mesVizinho({ de: '2026-10-01', ate: '2026-10-31' }, 1, HOJE)).toEqual({
      de: '2026-11-01',
      ate: '2026-11-30',
    });
    expect(mesVizinho({ de: '2026-11-01', ate: '2026-11-30' }, 1, HOJE)).toEqual(mesAte(HOJE));
  });
});

describe('periodoAnterior', () => {
  it('mês compara com o mês anterior inteiro', () => {
    expect(periodoAnterior(mesAte(HOJE), HOJE)).toEqual({ de: '2026-11-01', ate: '2026-11-30' });
  });

  it('outros períodos comparam com o mesmo número de dias antes', () => {
    expect(periodoAnterior(ultimosDias(3, HOJE), HOJE)).toEqual({ de: '2026-12-17', ate: '2026-12-19' });
    expect(periodoAnterior({ de: '2026-12-03', ate: '2026-12-06' }, HOJE)).toEqual({
      de: '2026-11-29',
      ate: '2026-12-02',
    });
  });

  it('um dia só não tem período anterior', () => {
    expect(periodoAnterior({ de: HOJE, ate: HOJE }, HOJE)).toBeNull();
  });
});

describe('datasDoPeriodo', () => {
  it('lista cada data, incluindo a primeira e a última, na virada do mês', () => {
    expect(datasDoPeriodo({ de: '2026-11-29', ate: '2026-12-01' })).toEqual(['2026-11-29', '2026-11-30', '2026-12-01']);
    expect(datasDoPeriodo({ de: HOJE, ate: HOJE })).toEqual([HOJE]);
  });
});

describe('erroDoPeriodo', () => {
  it('aceita um dia, um período passado e o máximo de 366 dias', () => {
    expect(erroDoPeriodo({ de: HOJE, ate: HOJE }, HOJE)).toBeNull();
    expect(erroDoPeriodo({ de: '2026-12-01', ate: '2026-12-10' }, HOJE)).toBeNull();
    expect(erroDoPeriodo({ de: '2025-12-22', ate: HOJE }, HOJE)).toBeNull();
  });

  it('recusa a data inicial depois da final', () => {
    expect(erroDoPeriodo({ de: '2026-12-10', ate: '2026-12-09' }, HOJE)).toBe(
      'A data inicial precisa ser anterior ou igual à final.',
    );
  });

  it('recusa data futura', () => {
    expect(erroDoPeriodo({ de: HOJE, ate: '2026-12-23' }, HOJE)).toBe('O período não pode passar de hoje.');
  });

  it('recusa mais de 366 dias', () => {
    expect(erroDoPeriodo({ de: '2025-12-21', ate: HOJE }, HOJE)).toBe('Escolha no máximo 366 dias.');
  });
});

describe('textoDoPeriodo', () => {
  it('hoje, outro dia e um intervalo', () => {
    expect(textoDoPeriodo({ de: HOJE, ate: HOJE }, HOJE)).toBe('hoje');
    expect(textoDoPeriodo({ de: '2026-12-21', ate: '2026-12-21' }, HOJE)).toBe('21/12/2026');
    expect(textoDoPeriodo({ de: '2026-12-18', ate: HOJE }, HOJE)).toBe('18/12 a 22/12');
  });

  it('em anos diferentes mostra o ano', () => {
    expect(textoDoPeriodo({ de: '2025-12-30', ate: '2026-01-02' }, HOJE)).toBe('30/12/2025 a 02/01/2026');
  });
});

describe('semLeiturasNoPeriodo', () => {
  it('diz qual período ficou sem leitura', () => {
    expect(semLeiturasNoPeriodo({ de: HOJE, ate: HOJE }, HOJE)).toBe('Sem leituras hoje.');
    expect(semLeiturasNoPeriodo({ de: '2026-12-21', ate: '2026-12-21' }, HOJE)).toBe('Sem leituras em 21/12/2026.');
    expect(semLeiturasNoPeriodo({ de: '2026-12-18', ate: HOJE }, HOJE)).toBe('Sem leituras de 18/12 a 22/12.');
  });
});
