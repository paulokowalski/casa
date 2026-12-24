import { describe, expect, it } from 'vitest';
import { textoDaSituacao } from './saude';

const hoje = new Date(2026, 11, 23, 8, 0);

describe('textoDaSituacao', () => {
  it('leitura de hoje mostra só a hora', () => {
    expect(textoDaSituacao({ ultimaLeitura: '2026-12-23T07:55:00' }, hoje)).toBe(
      'Tudo funcionando · última leitura às 07h55',
    );
  });

  it('leitura de ontem diz que foi ontem', () => {
    expect(textoDaSituacao({ ultimaLeitura: '2026-12-22T10:12:00' }, hoje)).toBe(
      'Tudo funcionando · última leitura ontem às 10h12',
    );
  });

  it('leitura de antes de ontem mostra o dia', () => {
    expect(textoDaSituacao({ ultimaLeitura: '2026-12-21T18:40:00' }, hoje)).toBe(
      'Tudo funcionando · última leitura em 21/12 às 18h40',
    );
  });

  it('na virada do mês a leitura do último dia do mês anterior é de ontem', () => {
    expect(textoDaSituacao({ ultimaLeitura: '2026-11-30T17:00:00' }, new Date(2026, 11, 1, 8, 0))).toBe(
      'Tudo funcionando · última leitura ontem às 17h00',
    );
  });

  it('na virada do ano a leitura de 31 de dezembro é de ontem', () => {
    expect(textoDaSituacao({ ultimaLeitura: '2026-12-31T17:00:00' }, new Date(2027, 0, 1, 8, 0))).toBe(
      'Tudo funcionando · última leitura ontem às 17h00',
    );
  });

  it('sem última leitura diz só que está funcionando', () => {
    expect(textoDaSituacao({ ultimaLeitura: null }, hoje)).toBe('Tudo funcionando');
  });
});
