import type { Resumo as ResumoCrianca } from '../../../modulos/crescimento/tipos';
import { crescimentoApi } from '../../../modulos/crescimento/api';
import { diaMes, plural, diasAte } from './comum';
import { PRIORIDADE } from '../../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../../types/avisos';

const DIAS_LEMBRETE_CONSULTA = 7;

export interface CriancaDoAviso {
  nome: string;
  podeEditar: boolean;
  resumo: ResumoCrianca;
}

export function avisosCrescimento(criancas: CriancaDoAviso[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  criancas.forEach(({ nome, podeEditar, resumo }) => {
    const primeiro = nome.trim().split(/\s+/)[0];
    const consulta = resumo.proximaConsulta;
    if (consulta) {
      const d = diasAte(consulta, agora);
      if (d >= 0 && d <= DIAS_LEMBRETE_CONSULTA) {
        out.push({
          id: `crescimento-consulta-${resumo.criancaId}`,
          icone: 'crianca',
          tom: d <= 1 ? 'ruim' : 'info',
          prioridade: d <= 1 ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
          link: '/crescimento',
          titulo: `Consulta de ${primeiro} ${d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`}`,
          texto: `Marcada para ${diaMes(consulta)}.`,
          acao:
            d === 0 && podeEditar
              ? {
                  rotulo: 'Já foi realizada',
                  executar: () => crescimentoApi.marcarRetornoRealizado(resumo.criancaId, consulta),
                }
              : undefined,
        });
      }
    }
    const atencao = resumo.alertas.filter((a) => a.nivel === 'ATENCAO');
    if (atencao.length > 0) {
      out.push({
        id: `crescimento-alertas-${resumo.criancaId}`,
        icone: 'crianca',
        tom: 'info',
        prioridade: PRIORIDADE.acompanhamento,
        link: '/crescimento',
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
