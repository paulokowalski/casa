import { describe, expect, it } from 'vitest';
import {
  cartaoDoRetorno,
  custoDigitado,
  custoDoCampo,
  custoNoCampo,
  previsaoNaTela,
  rodapeDaEconomiaDoMes,
  rodapeDesdeAInstalacao,
  textoDaTarifa,
} from './retorno';
import { formatCurrencyCurto } from '../../utils/format';
import type { RetornoSolar } from '../../types/geracaoSolar';

const hoje = new Date(2026, 11, 23, 12, 0);

const retorno = (r: Partial<RetornoSolar> = {}): RetornoSolar => ({
  tarifa: 1,
  kwhDoMes: 300,
  kwhDoAno: 5000,
  kwhDesdeAInstalacao: 7000,
  kwhDoMesNoAnoPassado: 400,
  desde: '2025-11',
  economiaDoMes: 300,
  economiaDoAno: 5000,
  economiaDesdeAInstalacao: 7000,
  custo: 25000,
  devolvido: 0.28,
  mesesParaPagar: 26,
  ...r,
});

describe('previsaoNaTela', () => {
  it('no mês em andamento prevê pela média dos dias completos', () => {
    const dias = [
      { dia: 1, geracao: 20 },
      { dia: 2, geracao: 10 },
      { dia: 23, geracao: 5 },
    ];
    expect(previsaoNaTela(dias, '2026', '12', hoje)).toBe(30 + 15 + 8 * 15);
  });

  it('mês fechado não tem previsão', () => {
    expect(previsaoNaTela([{ dia: 1, geracao: 20 }], '2026', '11', hoje)).toBeNull();
  });

  it('sem nenhum dia completo não há previsão', () => {
    expect(previsaoNaTela([{ dia: 23, geracao: 5 }], '2026', '12', hoje)).toBeNull();
    expect(previsaoNaTela([], '2026', '12', hoje)).toBeNull();
  });
});

describe('textoDaTarifa', () => {
  it('mostra a tarifa usada na estimativa', () => {
    expect(textoDaTarifa(0.95)).toBe('Estimativa pela tarifa de R$\u00a00,95/kWh');
    expect(textoDaTarifa(0.9512)).toBe('Estimativa pela tarifa de R$\u00a00,9512/kWh');
  });

  it('sem tarifa pede para informar no Início', () => {
    expect(textoDaTarifa(null)).toBe('Informe a tarifa no Início');
  });
});

describe('rodapeDaEconomiaDoMes', () => {
  it('no mês em andamento mostra a previsão e compara a previsão com o ano passado', () => {
    expect(rodapeDaEconomiaDoMes(retorno(), '2026', '12', 440, hoje)).toBe(
      `previsão: ${formatCurrencyCurto(440)} · +10% sobre dez/2025`,
    );
  });

  it('mês fechado compara o que gerou com o ano passado', () => {
    expect(rodapeDaEconomiaDoMes(retorno(), '2026', '11', null, hoje)).toBe('−25% sobre nov/2025');
  });

  it('mês em andamento sem previsão não compara', () => {
    expect(rodapeDaEconomiaDoMes(retorno(), '2026', '12', null, hoje)).toBeUndefined();
  });

  it('sem o mesmo mês no ano passado não compara', () => {
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMesNoAnoPassado: null }), '2026', '11', null, hoje)).toBeUndefined();
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMesNoAnoPassado: 0 }), '2026', '11', null, hoje)).toBeUndefined();
  });

  it('igual ao ano passado mostra 0%', () => {
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMes: 400 }), '2026', '11', null, hoje)).toBe('+0% sobre nov/2025');
  });

  it('queda menor que meio por cento não aparece como menos zero', () => {
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMes: 399 }), '2026', '11', null, hoje)).toBe('+0% sobre nov/2025');
  });

  it('janeiro já fechado compara com janeiro do ano anterior', () => {
    const fevereiro = new Date(2027, 1, 10, 12, 0);
    expect(rodapeDaEconomiaDoMes(retorno(), '2027', '01', null, fevereiro)).toBe('−25% sobre jan/2026');
  });

  it('mês futuro no mesmo ano não compara', () => {
    const outubro = new Date(2026, 9, 10, 12, 0);
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMes: 0 }), '2026', '11', null, outubro)).toBeUndefined();
  });

  it('mês futuro no ano seguinte não compara', () => {
    expect(rodapeDaEconomiaDoMes(retorno({ kwhDoMes: 0 }), '2027', '01', null, hoje)).toBeUndefined();
  });

  it('sem tarifa pede a tarifa', () => {
    expect(rodapeDaEconomiaDoMes(retorno({ tarifa: null }), '2026', '12', 440, hoje)).toBe(
      'Informe a tarifa no Início',
    );
  });
});

describe('rodapeDesdeAInstalacao', () => {
  it('diz desde quando conta', () => {
    expect(rodapeDesdeAInstalacao(retorno())).toBe('desde nov/2025');
  });

  it('sem geração nenhuma não diz nada', () => {
    expect(rodapeDesdeAInstalacao(retorno({ desde: null }))).toBeUndefined();
  });
});

describe('cartaoDoRetorno', () => {
  it('mostra quanto já voltou e quantos meses faltam', () => {
    expect(cartaoDoRetorno(retorno())).toEqual({ valor: '28%', rodape: 'devolvido · faltam ~26 meses' });
  });

  it('um mês só fica no singular', () => {
    expect(cartaoDoRetorno(retorno({ mesesParaPagar: 1 })).rodape).toBe('devolvido · falta ~1 mês');
  });

  it('já pago diz que se pagou', () => {
    expect(cartaoDoRetorno(retorno({ devolvido: 1.2, mesesParaPagar: 0 }))).toEqual({
      valor: '120%',
      rodape: 'o sistema já se pagou',
    });
  });

  it('sem meses completos não prevê', () => {
    expect(cartaoDoRetorno(retorno({ devolvido: 0.01, mesesParaPagar: null })).rodape).toBe(
      'devolvido · ainda sem um mês completo para prever',
    );
  });

  it('sem custo convida a informar', () => {
    expect(cartaoDoRetorno(retorno({ custo: null, devolvido: null, mesesParaPagar: null }))).toEqual({
      valor: '—',
      rodape: 'Informe quanto o sistema custou',
    });
  });

  it('com custo e sem tarifa pede a tarifa', () => {
    expect(cartaoDoRetorno(retorno({ tarifa: null, devolvido: null, mesesParaPagar: null }))).toEqual({
      valor: '—',
      rodape: 'Informe a tarifa no Início',
    });
  });
});

describe('custoDigitado', () => {
  it('põe a máscara a partir dos centavos', () => {
    expect(custoDigitado('2500000')).toBe('25.000,00');
    expect(custoDigitado('25.000,50')).toBe('25.000,50');
  });

  it('digitar um valor que começa com zero funciona tecla por tecla', () => {
    const campo = [...'0,05'].reduce((texto, tecla) => custoDigitado(texto + tecla), '');
    expect(campo).toBe('0,05');
  });

  it('valor que chega a zero deixa o campo vazio', () => {
    expect(custoDigitado('0,0')).toBe('');
    expect(custoDigitado('0,00')).toBe('');
  });

  it('sinal de menos e letras são ignorados', () => {
    expect(custoDigitado('-')).toBe('');
    expect(custoDigitado('-5000')).toBe('50,00');
    expect(custoDigitado('--5000')).toBe('50,00');
    expect(custoDigitado('25.000,00abc')).toBe('25.000,00');
    expect(custoDigitado('abc')).toBe('');
  });
});

describe('custoDoCampo', () => {
  it('lê o ponto de milhar e os centavos com vírgula', () => {
    expect(custoDoCampo('25.000,00')).toBe(25000);
    expect(custoDoCampo('25.000,50')).toBe(25000.5);
    expect(custoDoCampo('0,01')).toBe(0.01);
  });

  it('campo vazio ou só com espaços apaga o custo', () => {
    expect(custoDoCampo('')).toBeNull();
    expect(custoDoCampo('   ')).toBeNull();
  });
});

describe('custoNoCampo', () => {
  it('mostra o custo gravado no formato brasileiro e lê de volta o mesmo valor', () => {
    expect(custoNoCampo(25000.5)).toBe('25.000,50');
    expect(custoDoCampo(custoNoCampo(25000.5))).toBe(25000.5);
    expect(custoDoCampo(custoNoCampo(9999999999.99))).toBe(9999999999.99);
  });

  it('sem custo gravado o campo fica vazio', () => {
    expect(custoNoCampo(null)).toBe('');
  });
});
