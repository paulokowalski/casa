import { MONTHS_PT } from '../../../utils/format';
import type { FipeHistorico, Hoje, SolarAno, SolarHoje, SolarMes } from './tipos';
import type { InsightDia } from '../../../types/avisos';

export interface EntradaInsightsDoPainel {
  solarHoje: SolarHoje | null;
  solarMes: SolarMes | null;
  solarAno: SolarAno | null;
  fipe: FipeHistorico | null;
  tarifa: number;
  hoje: Hoje;
}

const HORA_DIA_ENCERRADO = 17;

const kwh = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kWh`;
const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 100 ? 0 : 2 });
const pct = (v: number) => `${Math.abs(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%`;

/** Avisos da geração solar e do valor do carro para o Resumo do dia. */
export function gerarInsightsDoPainel(e: EntradaInsightsDoPainel): InsightDia[] {
  return [...geracaoDeHoje(e), ...previsaoDoMes(e), ...recordeOuSequencia(e), ...valorDoCarro(e), ...geracaoNoAno(e)];
}

function geracaoDeHoje({ solarHoje, solarMes, hoje }: EntradaInsightsDoPainel): InsightDia[] {
  if (solarHoje?.kwh == null || !solarMes?.mediaDiaria) return [];
  const r = solarHoje.kwh / solarMes.mediaDiaria;
  if (r >= 1) {
    return [
      {
        id: 'sol-hoje',
        icone: 'sol',
        tom: 'bom',
        titulo: `Painéis ${pct(r - 1)} acima da média`,
        texto: `${kwh(solarHoje.kwh)} hoje; média diária do mês: ${kwh(solarMes.mediaDiaria)}.`,
      },
    ];
  }
  if (hoje.hora >= HORA_DIA_ENCERRADO) {
    return [
      {
        id: 'sol-hoje',
        icone: 'sol',
        tom: 'ruim',
        prioridade: 3,
        titulo: `Dia ${pct(1 - r)} abaixo da média`,
        texto: `${kwh(solarHoje.kwh)} hoje contra média de ${kwh(solarMes.mediaDiaria)}. Vale checar sujeira ou sombra nos painéis se repetir.`,
      },
    ];
  }
  return [
    {
      id: 'sol-hoje',
      icone: 'sol',
      tom: 'info',
      titulo: `${pct(r)} da média diária já gerada`,
      texto: `${kwh(solarHoje.kwh)} até agora; a média do mês é ${kwh(solarMes.mediaDiaria)} por dia.`,
    },
  ];
}

function previsaoDoMes({ solarMes, solarAno, tarifa, hoje }: EntradaInsightsDoPainel): InsightDia[] {
  if (!solarMes?.previsao || !solarAno) return [];
  const mesmoMes = solarAno.anterior[hoje.mes - 1];
  const economia = solarMes.previsao * tarifa;
  const nomeMes = MONTHS_PT[hoje.mes - 1];
  if (mesmoMes > 0) {
    const d = (solarMes.previsao - mesmoMes) / mesmoMes;
    return [
      {
        id: 'sol-prev',
        icone: 'grafico',
        tom: d >= 0 ? 'bom' : 'ruim',
        titulo: `${nomeMes[0].toUpperCase()}${nomeMes.slice(1)} deve fechar em ~${kwh(Math.round(solarMes.previsao))}`,
        texto: `${pct(d)} ${d >= 0 ? 'acima' : 'abaixo'} de ${nomeMes}/${hoje.ano - 1}; economia estimada de ${brl(economia)}.`,
      },
    ];
  }
  return [
    {
      id: 'sol-prev',
      icone: 'grafico',
      tom: 'info',
      titulo: `Previsão do mês: ~${kwh(Math.round(solarMes.previsao))}`,
      texto: `Economia estimada de ${brl(economia)} na conta de luz.`,
    },
  ];
}

/** Ontem como melhor dia do mês (com 5 dias ou mais de leitura) ou 3 dias seguidos até ontem acima da média. */
function recordeOuSequencia({ solarMes, hoje }: EntradaInsightsDoPainel): InsightDia[] {
  if (!solarMes?.mediaDiaria) return [];
  const completos = Object.keys(solarMes.porDia)
    .map(Number)
    .filter((d) => d < hoje.dia)
    .sort((a, b) => a - b);
  let seguidos = 0;
  for (let i = completos.length - 1; i >= 0; i--) {
    const d = completos[i];
    if (d !== hoje.dia - 1 - (completos.length - 1 - i) || solarMes.porDia[d] < solarMes.mediaDiaria) break;
    seguidos++;
  }
  const melhor = completos.reduce((m, d) => (solarMes.porDia[d] > (solarMes.porDia[m] ?? -1) ? d : m), 0);
  if (completos.length >= 5 && melhor === hoje.dia - 1) {
    return [
      {
        id: 'sol-recorde',
        icone: 'trofeu',
        tom: 'bom',
        titulo: 'Ontem foi o melhor dia do mês',
        texto: `${kwh(solarMes.porDia[melhor])} gerados, contra média de ${kwh(solarMes.mediaDiaria)} por dia.`,
      },
    ];
  }
  if (seguidos >= 3) {
    return [
      {
        id: 'sol-sequencia',
        icone: 'sol',
        tom: 'bom',
        titulo: `${seguidos} dias seguidos acima da média`,
        texto: `Os painéis passaram de ${kwh(solarMes.mediaDiaria)} por dia em todos eles.`,
      },
    ];
  }
  return [];
}

function valorDoCarro({ fipe }: EntradaInsightsDoPainel): InsightDia[] {
  if (fipe?.perdaUltimoMes == null || !fipe.atual) return [];
  const p = fipe.perdaUltimoMes;
  return [
    {
      id: 'fipe',
      icone: 'carro',
      tom: p > 0 ? 'ruim' : 'bom',
      titulo:
        p > 0
          ? `Carro perdeu ${brl(p)} no último mês`
          : p < 0
            ? `Carro valorizou ${brl(-p)} no último mês`
            : 'Valor FIPE estável no último mês',
      texto: `${fipe.descricao || 'FIPE atual'}: ${brl(fipe.atual)}${fipe.variacao12m !== null ? ` (${fipe.variacao12m <= 0 ? '−' : '+'}${pct(fipe.variacao12m)} em 12 meses)` : ''}.`,
    },
  ];
}

function geracaoNoAno({ solarAno, hoje }: EntradaInsightsDoPainel): InsightDia[] {
  if (!solarAno || solarAno.ytdAnterior <= 0) return [];
  const d = (solarAno.ytdAtual - solarAno.ytdAnterior) / solarAno.ytdAnterior;
  return [
    {
      id: 'ytd',
      icone: 'trofeu',
      tom: d >= 0 ? 'bom' : 'ruim',
      titulo: `Geração no ano ${pct(d)} ${d >= 0 ? 'acima' : 'abaixo'} de ${hoje.ano - 1}`,
      texto: `${kwh(Math.round(solarAno.ytdAtual))} até ${MONTHS_PT[Math.max(0, hoje.mes - 2)]}, contra ${kwh(Math.round(solarAno.ytdAnterior))}.`,
    },
  ];
}
