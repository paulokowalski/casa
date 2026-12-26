import { describe, expect, it } from 'vitest';
import { discosEnchendo, textoDoEnchimento, verificacaoDosAlertasEmDia } from './servidor';

const previsao = (diasParaEncher: number, nome = 'Mídia') => ({ nome, crescimentoPorDia: 10, diasParaEncher });

describe('discosEnchendo', () => {
  it('só os que enchem em até 60 dias, do mais apertado para o mais folgado', () => {
    expect(discosEnchendo([previsao(60, 'a'), previsao(61, 'b'), previsao(0, 'c')]).map((d) => d.nome)).toEqual([
      'c',
      'a',
    ]);
    expect(discosEnchendo([])).toEqual([]);
  });

  it('não muda a lista recebida', () => {
    const lista = [previsao(30, 'a'), previsao(5, 'b')];
    discosEnchendo(lista);
    expect(lista.map((d) => d.nome)).toEqual(['a', 'b']);
  });
});

describe('textoDoEnchimento', () => {
  it('diz em quantos dias, com singular e plural', () => {
    expect(textoDoEnchimento(previsao(45))).toBe('Mídia enche em cerca de 45 dias');
    expect(textoDoEnchimento(previsao(1))).toBe('Mídia enche em cerca de 1 dia');
  });

  it('sem um dia inteiro de folga diz que está para encher', () => {
    expect(textoDoEnchimento(previsao(0))).toBe('Mídia está para encher');
  });
});

describe('verificacaoDosAlertasEmDia', () => {
  const host = (verificadoEm: string | null, desatualizado = false) => ({
    desatualizado,
    lidoEm: '2026-12-26T10:00:00-03:00',
    alertas: { alertados: [], pendentes: [], verificadoEm },
  });

  it('vale até 45 minutos antes da leitura do host, em qualquer fuso', () => {
    expect(verificacaoDosAlertasEmDia(host('2026-12-26T09:50:00-03:00'))).toBe(true);
    expect(verificacaoDosAlertasEmDia(host('2026-12-26T12:15:00Z'))).toBe(true);
    expect(verificacaoDosAlertasEmDia(host('2026-12-26T12:14:00Z'))).toBe(false);
  });

  it('host parado ou alerta nunca verificado não vale', () => {
    expect(verificacaoDosAlertasEmDia(host('2026-12-26T09:50:00-03:00', true))).toBe(false);
    expect(verificacaoDosAlertasEmDia(host(null))).toBe(false);
    expect(verificacaoDosAlertasEmDia(host('sem data'))).toBe(false);
  });
});
