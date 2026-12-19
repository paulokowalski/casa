import { describe, expect, it } from 'vitest';
import type { SaudeDisco, ServidorDisco } from '../../types/servidor';
import {
  idade,
  inteiro,
  prefixoDoAlerta,
  subtituloDoDisco,
  temperaturaAgora,
  textoDaReserva,
  textoDaTemperaturaDaVida,
  textoDoLimite,
  textoDoTempoLigado,
  tomDoDesgaste,
} from './saudeDoDisco';

type Nvme = NonNullable<SaudeDisco['nvme']>;

function disco(campos: Partial<ServidorDisco> = {}): ServidorDisco {
  return {
    nome: 'sda',
    caminho: '/mnt/media',
    total: 4e12,
    usado: 0,
    pct: 0,
    modelo: 'HD 4TB',
    tipo: 'hdd',
    temperatura: 36,
    estadoTemperatura: 'ativo',
    temperaturaMedia: null,
    temperaturaMax: null,
    ...campos,
  };
}

const saude = (campos: Partial<SaudeDisco>) => ({ temperaturaLimiteAbsoluto: null, ...campos }) as SaudeDisco;

const nvme = (campos: Partial<Nvme>) => ({ reservaDisponivel: 100, reservaMinima: null, ...campos }) as Nvme;

describe('idade', () => {
  it('menos de dois meses fica em dias', () => {
    expect(idade(48)).toBe('2 dias');
  });

  it('menos de um ano fica em meses', () => {
    expect(idade(24 * 200)).toBe('7 meses');
  });

  it('a partir de um ano junta anos e meses, no singular quando é um', () => {
    expect(idade(24 * 365)).toBe('1 ano');
    expect(idade(27607)).toBe('3 anos e 2 meses');
    expect(idade(24 * 400)).toBe('1 ano e 1 mês');
  });

  it('sem horas não há idade', () => {
    expect(idade(null)).toBeNull();
  });
});

describe('inteiro', () => {
  it('formata com ponto de milhar e mostra um traço sem valor', () => {
    expect(inteiro(27607)).toBe('27.607');
    expect(inteiro(0)).toBe('0');
    expect(inteiro(null)).toBe('—');
    expect(inteiro(undefined)).toBe('—');
  });
});

describe('subtituloDoDisco', () => {
  it('junta tipo, modelo e tamanho', () => {
    expect(subtituloDoDisco(disco({ tipo: 'nvme', modelo: 'SSD X' }))).toMatch(/^NVMe · SSD X · /);
  });

  it('pula o que não veio', () => {
    expect(subtituloDoDisco(disco({ tipo: null, modelo: null }))).not.toContain(' · ');
  });
});

describe('temperaturaAgora', () => {
  it('mostra a temperatura, o repouso ou um traço', () => {
    expect(temperaturaAgora(disco())).toBe('36,0 °C');
    expect(temperaturaAgora(disco({ temperatura: null, estadoTemperatura: 'repouso' }))).toBe('em repouso');
    expect(temperaturaAgora(disco({ temperatura: null }))).toBe('—');
  });
});

describe('textoDoLimite', () => {
  it('mostra o limite e o absoluto quando há', () => {
    expect(textoDoLimite(saude({ temperaturaLimite: 60 }))).toBe('60,0 °C');
    expect(textoDoLimite(saude({ temperaturaLimite: 60, temperaturaLimiteAbsoluto: 70 }))).toBe(
      '60,0 °C · absoluto 70,0 °C',
    );
  });
});

describe('textoDaTemperaturaDaVida', () => {
  it('mostra a mínima e a máxima, com traço no que falta', () => {
    expect(textoDaTemperaturaDaVida(saude({ temperaturaMinVida: 18, temperaturaMaxVida: 52 }))).toBe(
      '18,0 °C / 52,0 °C',
    );
    expect(textoDaTemperaturaDaVida(saude({ temperaturaMinVida: null, temperaturaMaxVida: 52 }))).toBe('— / 52,0 °C');
  });
});

describe('textoDoTempoLigado', () => {
  it('mostra as horas e a idade aproximada', () => {
    expect(textoDoTempoLigado(27607)).toBe('27.607 h (3 anos e 2 meses)');
  });
});

describe('tomDoDesgaste', () => {
  it('verde até 80%, amarelo até 100% e vermelho a partir daí', () => {
    expect(tomDoDesgaste(79)).toBe('success');
    expect(tomDoDesgaste(80)).toBe('warning');
    expect(tomDoDesgaste(100)).toBe('error');
  });
});

describe('textoDaReserva', () => {
  it('mostra a reserva e a mínima quando há', () => {
    expect(textoDaReserva(nvme({ reservaDisponivel: 100 }))).toBe('100%');
    expect(textoDaReserva(nvme({ reservaDisponivel: 90, reservaMinima: 10 }))).toBe('90% (mín. 10%)');
  });
});

describe('prefixoDoAlerta', () => {
  it('lê o nível do alerta para quem usa leitor de tela', () => {
    expect(prefixoDoAlerta('critico')).toBe('Crítico: ');
    expect(prefixoDoAlerta('atencao')).toBe('Atenção: ');
    expect(prefixoDoAlerta('info')).toBe('Info: ');
  });
});
