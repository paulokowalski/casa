import type { Compromisso, Resumo as ResumoCrianca } from '../../types/crescimento';
import { diaMes, plural, diasAte } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const DIAS_LEMBRETE_CONSULTA = 7;

export interface CriancaDoAviso {
  nome: string;
  resumo: ResumoCrianca;
  vacinas: Compromisso[];
}

function avisosDasVacinas(primeiroNome: string, criancaId: string, vacinas: Compromisso[]): InsightDia[] {
  const atrasadas = vacinas.filter((v) => v.atrasado).sort((a, b) => a.data.localeCompare(b.data));
  if (atrasadas.length === 0) return [];
  const maisAntiga = atrasadas[0];
  const doses = atrasadas.reduce((total, v) => total + v.referencias.length, 0);
  const comum = {
    id: `crescimento-vacinas-${criancaId}`,
    tom: 'ruim' as const,
    prioridade: PRIORIDADE.urgente,
    link: `/crescimento?c=${criancaId}&aba=vacinas`,
  };
  if (doses === 1)
    return [
      {
        ...comum,
        titulo: `${primeiroNome}: vacina atrasada`,
        texto: `${maisAntiga.detalhe ?? maisAntiga.titulo}, prevista para ${diaMes(maisAntiga.data)}.`,
      },
    ];
  return [
    {
      ...comum,
      titulo: `${primeiroNome}: ${doses} vacinas atrasadas`,
      texto: `A mais antiga estava prevista para ${diaMes(maisAntiga.data)}. Se já tomou, registre em Vacinas.`,
    },
  ];
}

export function avisosCrescimento(criancas: CriancaDoAviso[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  criancas.forEach(({ nome, resumo, vacinas }) => {
    const primeiro = nome.trim().split(/\s+/)[0];
    out.push(...avisosDasVacinas(primeiro, resumo.criancaId, vacinas));
    const consulta = resumo.proximaConsulta;
    if (consulta) {
      const d = diasAte(consulta, agora);
      if (d >= 0 && d <= DIAS_LEMBRETE_CONSULTA) {
        out.push({
          id: `crescimento-consulta-${resumo.criancaId}`,
          tom: d <= 1 ? 'ruim' : 'info',
          prioridade: d <= 1 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
          link: `/crescimento?c=${resumo.criancaId}&aba=diario`,
          titulo: `Consulta de ${primeiro} ${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`}`,
          texto: `Marcada para ${diaMes(consulta)}.`,
        });
      }
    }
    const atencao = resumo.alertas.filter((a) => a.nivel === 'ATENCAO');
    if (atencao.length > 0) {
      out.push({
        id: `crescimento-alertas-${resumo.criancaId}`,
        tom: 'info',
        prioridade: PRIORIDADE.acompanhamento,
        link: `/crescimento?c=${resumo.criancaId}&aba=curvas`,
        titulo: `${primeiro}: ${atencao[0].titulo}`,
        texto:
          atencao.length > 1
            ? `E mais ${atencao.length - 1} ${plural(atencao.length - 1, 'ponto', 'pontos')} para olhar no Crescimento.`
            : 'Veja os detalhes no Crescimento.',
      });
    }
  });
  return out;
}
