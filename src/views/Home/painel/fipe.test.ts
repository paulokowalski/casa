import { describe, expect, it } from 'vitest';
import { montarFipe } from './fipe';

type Historico = { mesReferencia: string; valor: number }[];

const carro = (historico: Historico, apelido = 'Carro') => ({ id: apelido, apelido, modelo: 'Modelo 1.0', historico });

const ultimosValores: Historico = [
  { mesReferencia: '03/2026', valor: 48000 },
  { mesReferencia: '01/2026', valor: 50000 },
  { mesReferencia: '02/2026', valor: 0 },
  { mesReferencia: '12/2025', valor: 51000 },
];

describe('montarFipe', () => {
  it('ordena por mês, ignora valores zerados e projeta pela média dos meses corridos', () => {
    const [f] = montarFipe([carro(ultimosValores)]).carros;
    expect(f.pontos.map((p) => p.rotulo)).toEqual(['dez/25', 'jan/26', 'mar/26']);
    expect(f.nome).toBe('Carro');
    expect(f.descricao).toBe('Carro · Modelo 1.0');
    expect(f.atual).toBe(48000);
    expect(f.variacao).toMatchObject({ meses: 3, diferenca: -3000, mediaMensal: -1000 });
    expect(f.projecao12m).toBe(36000);
  });

  it('usa só os últimos 12 meses corridos', () => {
    const historico = Array.from({ length: 20 }, (_, i) => ({
      mesReferencia: `${String((i % 12) + 1).padStart(2, '0')}/${2024 + Math.floor(i / 12)}`,
      valor: 60000 - i * 100,
    }));
    const [f] = montarFipe([carro(historico)]).carros;
    expect(f.pontos).toHaveLength(13);
    expect(f.pontos[0].rotulo).toBe('ago/24');
  });

  it('projeção não fica negativa e não existe sem variação', () => {
    const [caindo, novo] = montarFipe([
      carro([
        { mesReferencia: '01/2026', valor: 10000 },
        { mesReferencia: '02/2026', valor: 5000 },
      ]),
      carro([{ mesReferencia: '02/2026', valor: 5000 }]),
    ]).carros;
    expect(caindo.projecao12m).toBe(0);
    expect(novo).toMatchObject({ atual: 5000, variacao: null, projecao12m: null });
  });

  it('com um carro o resumo é o próprio carro', () => {
    expect(montarFipe([carro(ultimosValores)])).toMatchObject({ total: 48000, descricao: 'Carro · Modelo 1.0' });
  });

  it('com dois carros soma os valores e diz quantos são', () => {
    const outro = carro([{ mesReferencia: '03/2026', valor: 30000 }], 'Outro');
    expect(montarFipe([carro(ultimosValores), outro])).toMatchObject({ total: 78000, descricao: '2 carros' });
  });

  it('diz quantos carros ficaram fora da soma por não terem valor', () => {
    const semValor = [carro([], 'Novo'), carro([], 'Novo 2')];
    expect(montarFipe([carro(ultimosValores), semValor[0]])).toMatchObject({
      total: 48000,
      descricao: '2 carros · 1 sem valor',
    });
    expect(montarFipe(semValor)).toMatchObject({ total: null, descricao: '2 carros · 2 sem valor' });
  });

  it('sem carro não tem valor', () => {
    expect(montarFipe([])).toEqual({ carros: [], total: null, descricao: '' });
    expect(montarFipe(null)).toEqual({ carros: [], total: null, descricao: '' });
  });
});
