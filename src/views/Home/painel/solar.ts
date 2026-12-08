import type { Hoje, SolarAno, SolarHoje, SolarMes } from './tipos';
import { curvaDoDia, geracaoPorMes, somaPorDia, type GeracaoDiaApi, type GeracaoMesApi } from '../../../lib/energia';

export const pad = (n: number) => String(n).padStart(2, '0');

export type { GeracaoDiaApi, GeracaoMesApi } from '../../../lib/energia';

export function montarSolarHoje(dados: GeracaoDiaApi | null | undefined): SolarHoje {
  const { curva, kwh } = curvaDoDia(dados);
  const pico = curva.reduce<SolarHoje['pico']>((max, c) => (!max || c.potencia > max.potencia ? c : max), null);
  return {
    kwh,
    curva,
    pico: pico && pico.potencia > 0 ? pico : null,
    agora: curva.length ? curva[curva.length - 1] : null,
  };
}

/**
 * Soma as leituras por dia. A média usa só os dias completos (antes de hoje) e a previsão do mês soma o que já foi
 * gerado, hoje pelo maior entre o gerado e a média, e a média em cada dia que falta.
 */
export function montarSolarMes(valores: unknown, hoje: Hoje): SolarMes {
  const porDia = somaPorDia(valores);
  const diasNoMes = new Date(hoje.ano, hoje.mes, 0).getDate();
  const acumulado = Object.keys(porDia).reduce((a, k) => a + porDia[Number(k)], 0);
  const completos = Object.keys(porDia)
    .map(Number)
    .filter((d) => d < hoje.dia && porDia[d] > 0);
  const mediaDiaria = completos.length ? completos.reduce((a, d) => a + porDia[d], 0) / completos.length : null;
  const hojeKwh = porDia[hoje.dia] || 0;
  const restantes = diasNoMes - hoje.dia;
  const previsao =
    mediaDiaria !== null ? acumulado - hojeKwh + Math.max(hojeKwh, mediaDiaria) + restantes * mediaDiaria : null;
  return { porDia, acumulado, mediaDiaria, previsao, diasNoMes };
}

/** Ano atual contra o anterior; o acumulado do ano compara só os meses já fechados. */
export function montarSolarAno(atualBruto: GeracaoMesApi[], anteriorBruto: GeracaoMesApi[], hoje: Hoje): SolarAno {
  const atual = geracaoPorMes(atualBruto);
  const anterior = geracaoPorMes(anteriorBruto || []);
  const mesesCompletos = hoje.mes - 1;
  const ytdAtual = atual.slice(0, mesesCompletos).reduce((a, b) => a + b, 0);
  const ytdAnterior = anterior.slice(0, mesesCompletos).reduce((a, b) => a + b, 0);
  let melhorMes: SolarAno['melhorMes'] = null;
  atual.forEach((v, i) => {
    if (v > 0 && (!melhorMes || v > melhorMes.valor)) melhorMes = { idx: i, valor: v };
  });
  return { atual, anterior, ytdAtual, ytdAnterior, melhorMes };
}
