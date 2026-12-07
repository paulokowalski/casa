import { describe, expect, it } from 'vitest';
import { montarFipe } from './fipe';

const carro = (historico: { mesReferencia: string; valor: number }[]) => [
  { apelido: 'Carro', modelo: 'Modelo 1.0', historico },
];

describe('montarFipe', () => {
  it('ordena por mês, ignora valores zerados e calcula perda e projeção', () => {
    const f = montarFipe(
      carro([
        { mesReferencia: '03/2026', valor: 48000 },
        { mesReferencia: '01/2026', valor: 50000 },
        { mesReferencia: '02/2026', valor: 0 },
        { mesReferencia: '12/2025', valor: 51000 },
      ]),
    );
    expect(f.pontos.map((p) => p.referencia)).toEqual(['12/2025', '01/2026', '03/2026']);
    expect(f.descricao).toBe('Carro · Modelo 1.0');
    expect(f.atual).toBe(48000);
    expect(f.perdaUltimoMes).toBe(2000);
    expect(f.perdaMensalMedia).toBe(1500);
    expect(f.variacao12m).toBeCloseTo(-3000 / 51000);
    expect(f.projecao12m).toBe(30000);
  });

  it('usa só os últimos 13 meses', () => {
    const historico = Array.from({ length: 20 }, (_, i) => ({
      mesReferencia: `${String((i % 12) + 1).padStart(2, '0')}/${2024 + Math.floor(i / 12)}`,
      valor: 60000 - i * 100,
    }));
    const f = montarFipe(carro(historico));
    expect(f.pontos).toHaveLength(13);
    expect(f.pontos[0].referencia).toBe('08/2024');
  });

  it('projeção não fica negativa', () => {
    const f = montarFipe(
      carro([
        { mesReferencia: '01/2026', valor: 10000 },
        { mesReferencia: '02/2026', valor: 5000 },
      ]),
    );
    expect(f.projecao12m).toBe(0);
  });

  it('sem carro não tem valor', () => {
    expect(montarFipe([])).toMatchObject({ descricao: '', atual: null, perdaUltimoMes: null, projecao12m: null });
    expect(montarFipe(null).pontos).toEqual([]);
  });
});
