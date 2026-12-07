import { describe, expect, it } from 'vitest';
import { gerarInsightsDoPainel, type EntradaInsightsDoPainel } from './insights';
import type { FipeHistorico, SolarAno, SolarMes } from './tipos';

const HOJE = { ano: 2026, mes: 3, dia: 10, hora: 14, iso: '2026-03-10' };

const mes = (porDia: Record<number, number>, campos: Partial<SolarMes> = {}): SolarMes => ({
  porDia,
  acumulado: 0,
  mediaDiaria: 20,
  previsao: null,
  diasNoMes: 31,
  ...campos,
});

const ano = (campos: Partial<SolarAno> = {}): SolarAno => ({
  atual: Array(12).fill(0),
  anterior: Array(12).fill(0),
  ytdAtual: 0,
  ytdAnterior: 0,
  melhorMes: null,
  ...campos,
});

const fipe = (campos: Partial<FipeHistorico> = {}): FipeHistorico => ({
  pontos: [],
  descricao: 'Carro · Modelo',
  atual: 48000,
  variacao12m: -0.1,
  perdaMensalMedia: 500,
  perdaUltimoMes: 400,
  projecao12m: 42000,
  ...campos,
});

function gerar(campos: Partial<EntradaInsightsDoPainel>) {
  return gerarInsightsDoPainel({
    solarHoje: null,
    solarMes: null,
    solarAno: null,
    fipe: null,
    tarifa: 1,
    hoje: HOJE,
    ...campos,
  });
}

const solarHoje = (kwh: number) => ({ kwh, curva: [], pico: null, agora: null });

describe('gerarInsightsDoPainel', () => {
  it('sem dados não avisa nada', () => {
    expect(gerar({})).toEqual([]);
  });

  it('geração de hoje: acima da média é bom; abaixo só vira alerta depois das 17h', () => {
    const solarMes = mes({ 1: 20 });
    expect(gerar({ solarHoje: solarHoje(25), solarMes })[0]).toMatchObject({ id: 'sol-hoje', tom: 'bom' });
    expect(gerar({ solarHoje: solarHoje(10), solarMes })[0]).toMatchObject({ tom: 'info' });
    expect(gerar({ solarHoje: solarHoje(10), solarMes, hoje: { ...HOJE, hora: 17 } })[0]).toMatchObject({
      tom: 'ruim',
      prioridade: 3,
    });
  });

  it('previsão do mês compara com o mesmo mês do ano anterior e estima a economia', () => {
    const anterior = Array(12).fill(0);
    anterior[2] = 400;
    const [aviso] = gerar({
      solarMes: mes({}, { mediaDiaria: null, previsao: 500 }),
      solarAno: ano({ anterior }),
      tarifa: 1,
    });
    expect(aviso).toMatchObject({ id: 'sol-prev', tom: 'bom' });
    expect(aviso.texto).toContain('25%');
    expect(aviso.texto).toContain('500');

    const [semAnterior] = gerar({ solarMes: mes({}, { mediaDiaria: null, previsao: 500 }), solarAno: ano() });
    expect(semAnterior).toMatchObject({ id: 'sol-prev', tom: 'info' });
  });

  it('ontem como melhor dia do mês, com pelo menos 5 dias de leitura', () => {
    const porDia = { 5: 10, 6: 15, 7: 18, 8: 12, 9: 30 };
    expect(gerar({ solarMes: mes(porDia) }).map((a) => a.id)).toEqual(['sol-recorde']);
  });

  it('3 dias seguidos até ontem acima da média', () => {
    const porDia = { 1: 50, 7: 21, 8: 22, 9: 25 };
    expect(gerar({ solarMes: mes(porDia) })).toEqual([expect.objectContaining({ id: 'sol-sequencia' })]);
    expect(gerar({ solarMes: mes({ 1: 50, 7: 21, 9: 25 }) })).toEqual([]);
  });

  it('valor do carro: perda, valorização ou estável', () => {
    expect(gerar({ fipe: fipe() })[0]).toMatchObject({ id: 'fipe', tom: 'ruim' });
    expect(gerar({ fipe: fipe() })[0].texto).toContain('−10% em 12 meses');
    expect(gerar({ fipe: fipe({ perdaUltimoMes: -300 }) })[0].titulo).toMatch(/^Carro valorizou/);
    expect(gerar({ fipe: fipe({ perdaUltimoMes: 0 }) })[0].titulo).toBe('Valor FIPE estável no último mês');
    expect(gerar({ fipe: fipe({ perdaUltimoMes: null }) })).toEqual([]);
  });

  it('geração no ano contra o ano anterior', () => {
    const [aviso] = gerar({ solarAno: ano({ ytdAtual: 900, ytdAnterior: 600 }) });
    expect(aviso).toMatchObject({ id: 'ytd', tom: 'bom' });
    expect(aviso.titulo).toBe('Geração no ano 50% acima de 2025');
  });
});
