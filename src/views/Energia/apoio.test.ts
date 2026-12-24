import { describe, expect, it } from 'vitest';
import {
  anosComGeracao,
  anosDoComparativo,
  anosDoFiltro,
  avisoDosAnosQueFalharam,
  descricaoDoComparativo,
  diaPadrao,
  duracao,
  emAndamento,
  kw,
  limitesDoFiltro,
  mesVizinho,
  pontosDoComparativo,
  rodapeDoMes,
  tituloDoDia,
  variacaoNoAnoAnterior,
  type AnoDoComparativo,
} from './apoio';
import { ANO_INICIAL_ENERGIA } from '../../contexts/EnergiaContext';

const mesesCom = (valores: Record<number, number>) => Array.from({ length: 12 }, (_, i) => valores[i] ?? 0);
const ano = (n: number, porMes: number[]): AnoDoComparativo => ({
  ano: n,
  porMes,
  total: porMes.reduce((a, v) => a + v, 0),
});

describe('diaPadrao', () => {
  const hoje = new Date(2026, 11, 17, 23, 30);

  it('no mês de hoje abre o dia de hoje', () => {
    expect(diaPadrao('2026', '12', hoje)).toBe(17);
  });

  it('em outro mês ou outro ano não abre dia', () => {
    expect(diaPadrao('2026', '11', hoje)).toBeNull();
    expect(diaPadrao('2025', '12', hoje)).toBeNull();
  });
});

describe('filtro de mês', () => {
  it('anos vão do primeiro com painéis até o ano que vem', () => {
    expect(ANO_INICIAL_ENERGIA).toBe(2024);
    expect(anosDoFiltro(2026)).toEqual(['2024', '2025', '2026', '2027']);
  });

  it('mês anterior e próximo, virando o ano nos dois sentidos', () => {
    expect(mesVizinho('2026', '06', 1)).toEqual({ ano: '2026', mes: '07' });
    expect(mesVizinho('2026', '06', -1)).toEqual({ ano: '2026', mes: '05' });
    expect(mesVizinho('2026', '12', 1)).toEqual({ ano: '2027', mes: '01' });
    expect(mesVizinho('2026', '01', -1)).toEqual({ ano: '2025', mes: '12' });
  });

  it('setas desligam em janeiro do primeiro ano e em dezembro do último', () => {
    const anos = anosDoFiltro(2026);
    expect(limitesDoFiltro('2024', '01', anos)).toEqual({ primeiro: true, ultimo: false });
    expect(limitesDoFiltro('2024', '02', anos)).toEqual({ primeiro: false, ultimo: false });
    expect(limitesDoFiltro('2027', '11', anos)).toEqual({ primeiro: false, ultimo: false });
    expect(limitesDoFiltro('2027', '12', anos)).toEqual({ primeiro: false, ultimo: true });
  });
});

describe('anos do comparativo', () => {
  it('no máximo os 5 mais recentes', () => {
    expect(anosDoComparativo(2030, 5)).toEqual([2026, 2027, 2028, 2029, 2030]);
  });

  it('não passa do primeiro ano com painéis', () => {
    expect(anosDoComparativo(2026, 5)).toEqual([2024, 2025, 2026]);
    expect(anosDoComparativo(2024, 5)).toEqual([2024]);
  });

  it('ano que falhou ou sem geração sai; o resto ganha o total', () => {
    expect(
      anosComGeracao([
        { ano: 2024, porMes: null },
        { ano: 2025, porMes: mesesCom({}) },
        { ano: 2026, porMes: mesesCom({ 0: 300, 11: 150.5 }) },
      ]),
    ).toEqual([{ ano: 2026, porMes: mesesCom({ 0: 300, 11: 150.5 }), total: 450.5 }]);
  });
});

describe('avisoDosAnosQueFalharam', () => {
  it('sem falha não há aviso', () => {
    expect(avisoDosAnosQueFalharam([{ ano: 2025, porMes: mesesCom({}) }])).toBeNull();
    expect(avisoDosAnosQueFalharam([])).toBeNull();
  });

  it('um ano que falhou', () => {
    expect(
      avisoDosAnosQueFalharam([
        { ano: 2025, porMes: null },
        { ano: 2026, porMes: mesesCom({ 0: 300 }) },
      ]),
    ).toBe('Não foi possível carregar a geração de 2025.');
  });

  it('vários anos que falharam, em ordem', () => {
    expect(
      avisoDosAnosQueFalharam([
        { ano: 2024, porMes: null },
        { ano: 2025, porMes: null },
        { ano: 2026, porMes: null },
      ]),
    ).toBe('Não foi possível carregar a geração de 2024, 2025 e 2026.');
  });
});

describe('pontosDoComparativo', () => {
  it('um ponto por mês, mês sem geração fica nulo', () => {
    const pontos = pontosDoComparativo([ano(2025, mesesCom({ 0: 300 })), ano(2026, mesesCom({ 1: 280 }))]);
    expect(pontos).toHaveLength(12);
    expect(pontos[0]).toEqual({ idx: 0, mes: 'jan', a2025: 300, a2026: null });
    expect(pontos[1]).toEqual({ idx: 1, mes: 'fev', a2025: null, a2026: 280 });
  });

  it('sem anos os meses ficam sem linhas', () => {
    expect(pontosDoComparativo([])[11]).toEqual({ idx: 11, mes: 'dez' });
  });
});

describe('variacaoNoAnoAnterior', () => {
  const a2025 = ano(2025, mesesCom({ 0: 400, 1: 0 }));
  const a2026 = ano(2026, mesesCom({ 0: 300, 1: 200 }));

  it('alta e queda contra o mesmo mês do ano anterior', () => {
    expect(variacaoNoAnoAnterior([a2025, a2026], a2026, 0)).toBe(-25);
    expect(variacaoNoAnoAnterior([a2025, ano(2026, mesesCom({ 0: 500 }))], ano(2026, mesesCom({ 0: 500 })), 0)).toBe(
      25,
    );
  });

  it('sem geração no mês do ano anterior ou sem o ano anterior não tem variação', () => {
    expect(variacaoNoAnoAnterior([a2025, a2026], a2026, 1)).toBeNull();
    expect(variacaoNoAnoAnterior([a2026], a2026, 0)).toBeNull();
  });
});

describe('textos da energia', () => {
  it('descrição do gráfico para leitor de tela', () => {
    expect(descricaoDoComparativo([ano(2025, mesesCom({ 0: 1234.4 })), ano(2026, mesesCom({ 0: 10 }))])).toBe(
      'Geração por mês comparada entre 2025, 2026. 2025: 1.234 kWh no ano; 2026: 10 kWh no ano.',
    );
  });

  it('potência em W abaixo de 1 kW e em kW a partir dele', () => {
    expect(kw(0)).toBe('0 W');
    expect(kw(850.4)).toBe('850 W');
    expect(kw(1000)).toBe('1 kW');
    expect(kw(999.4)).toBe('999 W');
    expect(kw(999.6)).toBe('1 kW');
    expect(kw(3250)).toBe('3,3 kW');
  });

  it('duração em horas e minutos com dois dígitos', () => {
    expect(duracao(0)).toBe('0h00');
    expect(duracao(65)).toBe('1h05');
    expect(duracao(725)).toBe('12h05');
  });
});

describe('mês e dia em andamento', () => {
  const hoje = new Date(2026, 11, 23, 15, 0);

  it('o mês de hoje está em andamento; outro mês não', () => {
    expect(emAndamento('2026', '12', hoje)).toBe(true);
    expect(emAndamento('2026', '11', hoje)).toBe(false);
    expect(emAndamento('2025', '12', hoje)).toBe(false);
  });

  it('o rodapé do mês de hoje diz até que dia vai', () => {
    expect(rodapeDoMes('2026', '12', 20, hoje)).toBe('até hoje, dia 23 · 20 dias com geração');
  });

  it('mês fechado mostra só os dias com geração', () => {
    expect(rodapeDoMes('2026', '11', 30, hoje)).toBe('30 dias com geração');
  });

  it('um dia com geração fica no singular, no mês de hoje e no fechado', () => {
    expect(rodapeDoMes('2026', '12', 1, hoje)).toBe('até hoje, dia 23 · 1 dia com geração');
    expect(rodapeDoMes('2026', '11', 1, hoje)).toBe('1 dia com geração');
  });

  it('nenhum e dois dias com geração ficam no plural', () => {
    expect(rodapeDoMes('2026', '12', 0, hoje)).toBe('até hoje, dia 23 · 0 dias com geração');
    expect(rodapeDoMes('2026', '11', 2, hoje)).toBe('2 dias com geração');
  });

  it('o dia de hoje na curva diz que está em andamento', () => {
    expect(tituloDoDia('2026', '12', 23, hoje)).toBe('Dia 23 de dezembro de 2026 · em andamento');
    expect(tituloDoDia('2026', '12', 22, hoje)).toBe('Dia 22 de dezembro de 2026');
  });
});
