import { describe, expect, it } from 'vitest';
import { fichaDoAr, resumoDaFicha } from './fichas';

describe('fichaDoAr', () => {
  it('cada ar da casa tem a ficha da etiqueta e o link do suporte da LG', () => {
    expect(fichaDoAr('climate.ar_condicionado_quarto')).toMatchObject({
      modelo: 'LG S4-Q12JA31C',
      manual: 'https://gscs-b2c.lge.com/downloadFile?fileId=RGseEY9yPahx8xAR55IxA',
    });
    expect(fichaDoAr('climate.ar_condicionado')?.modelo).toBe('LG S4-W18KLRPA');
    expect(fichaDoAr('climate.ar_condicionado')?.manual).toBe(
      'https://gscs-b2c.lge.com/downloadFile?fileId=uri2F6ixsvEGMzOIvL19RQ',
    );
    expect(fichaDoAr('climate.ar_condicionado_2')?.manual).toBe(
      'https://gscs-manual.lge.com/DGZ/MFL71982490/pt-br/main.html',
    );
    expect(fichaDoAr('climate.ar_condicionado_2')?.modelo).toBe('LG S3-Q09AA31F');
  });

  it('ar sem ficha cadastrada fica sem ficha', () => {
    expect(fichaDoAr('climate.outro')).toBeNull();
  });
});

describe('resumoDaFicha', () => {
  it('junta capacidade, ciclo, selo do Inmetro e corrente', () => {
    expect(resumoDaFicha(fichaDoAr('climate.ar_condicionado_quarto')!)).toBe(
      '12.000 BTU · só frio · Inmetro A, 22,8 kWh/mês · 6 A',
    );
    expect(resumoDaFicha(fichaDoAr('climate.ar_condicionado')!)).toBe(
      '18.000 BTU · quente e frio · Inmetro A, 34,2 kWh/mês · 7,4 A',
    );
  });

  it('sem o selo do Inmetro mostra só o que a etiqueta tem', () => {
    expect(resumoDaFicha(fichaDoAr('climate.ar_condicionado_2')!)).toBe('9.000 BTU · só frio · 5,5 A');
  });

  it('sem a corrente ela fica de fora', () => {
    expect(resumoDaFicha({ ...fichaDoAr('climate.ar_condicionado_2')!, corrente: null })).toBe('9.000 BTU · só frio');
  });
});
