import { idxDaData } from '../parcelas';
import { fmt, pct } from './formato';
import type { Analise, CompraRegistro, FatorSaude } from './tipos';

export interface EntradaSaude {
  totalMes: number;
  pctParcelado: number;
  media6: number | null;
  orcamento: Analise['orcamento'];
  serie12: Analise['serie12'];
  registros: CompraRegistro[];
  refIdx: number;
}

type Motivo = 'orcamento' | 'parcelado' | 'media' | 'tendencia' | 'longas';

/** Nota de 0 a 100: começa em 100 e perde pontos por orçamento, parcelado, média, tendência e parcelas longas. */
export function calcularSaude(e: EntradaSaude): Analise['score'] {
  const penalidades: { motivo: Motivo; valor: number }[] = [];
  const fatores: FatorSaude[] = [];

  if (e.orcamento) {
    const u = e.orcamento.usadoPct;
    fatores.push({
      texto: u <= 1 ? `Dentro do orçamento (${pct(u)})` : `Orçamento estourado (${pct(u)})`,
      ok: u <= 0.9 ? true : u <= 1 ? null : false,
    });
    if (u > 1) penalidades.push({ motivo: 'orcamento', valor: 25 });
    else if (u > 0.9) penalidades.push({ motivo: 'orcamento', valor: 10 });
  } else {
    fatores.push({ texto: 'Defina um orçamento mensal para uma nota mais precisa', ok: null });
  }

  fatores.push({
    texto: `Parcelado = ${pct(e.pctParcelado)} do mês (ideal < 30%)`,
    ok: e.pctParcelado <= 0.3,
  });
  if (e.pctParcelado > 0.3)
    penalidades.push({ motivo: 'parcelado', valor: Math.min(25, (e.pctParcelado * 100 - 30) * 0.8) });

  if (e.media6) {
    const r = e.totalMes / e.media6;
    fatores.push({
      texto: r <= 1 ? `Abaixo da média de 6 meses` : `${pct(r - 1)} acima da média de 6 meses`,
      ok: r <= 1.05,
    });
    if (r > 1.1) penalidades.push({ motivo: 'media', valor: 10 });
    else if (r > 1.05) penalidades.push({ motivo: 'media', valor: 5 });
  }

  const s = e.serie12.map((x) => x.valor);
  const tendenciaAlta = s[11] > s[10] && s[10] > s[9] && s[9] > 0;
  fatores.push({
    texto: tendenciaAlta ? 'Gastos subindo há 3 meses seguidos' : 'Sem tendência de alta contínua',
    ok: !tendenciaAlta,
  });
  if (tendenciaAlta) penalidades.push({ motivo: 'tendencia', valor: 10 });

  const longas = e.registros.filter((r) => {
    const ini = idxDaData(r.dataCompra);
    const n = Number(r.numeroParcelas) || 1;
    return n > 12 && ini !== null && ini + n > e.refIdx;
  }).length;
  fatores.push({
    texto: longas === 0 ? 'Nenhuma compra ativa acima de 12x' : `${longas} compra(s) ativa(s) acima de 12x`,
    ok: longas === 0,
  });
  if (longas > 0) penalidades.push({ motivo: 'longas', valor: Math.min(10, longas * 5) });

  const totalPenalidade = penalidades.reduce((a, p) => a + p.valor, 0);
  const nota = Math.max(0, Math.min(100, Math.round(100 - totalPenalidade)));
  const rotulo: Analise['score']['rotulo'] = nota >= 80 ? 'Saudável' : nota >= 60 ? 'Atenção' : 'Crítico';
  const pior = penalidades.slice().sort((a, b) => b.valor - a.valor)[0];
  return { nota, rotulo, fatores, dica: pior ? dicaPara(pior.motivo, e) : DICA_EQUILIBRADO };
}

const DICA_EQUILIBRADO = 'Continue assim! Seus gastos estão equilibrados neste mês.';

function dicaPara(motivo: Motivo, e: EntradaSaude): string {
  switch (motivo) {
    case 'orcamento':
      return e.orcamento && e.orcamento.restante < 0
        ? `Corte ${fmt(-e.orcamento.restante)} nos próximos meses para voltar ao orçamento.`
        : 'Você está perto do limite do orçamento: segure gastos não essenciais até o fim do mês.';
    case 'parcelado':
      return `Reduza o parcelado para menos de ${fmt(e.totalMes * 0.3)}/mês evitando novos parcelamentos até algumas parcelas terminarem.`;
    case 'media':
      return `Tente voltar para perto da sua média (${fmt(e.media6 || 0)}) no próximo mês.`;
    case 'tendencia':
      return 'Seus gastos sobem há 3 meses. Escolha uma categoria para congelar no próximo mês.';
    case 'longas':
      return 'Evite parcelamentos acima de 12x: eles prendem o orçamento por muito tempo.';
  }
}
