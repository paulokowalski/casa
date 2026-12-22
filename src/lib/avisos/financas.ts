import type { FinancasHome } from '../../hooks/useFinancasHome';
import { MONTHS_PT, dateToISO } from '../../utils/format';
import { soma } from '../financas/apoioDaVisao';
import { nomeSemMarcacao } from '../financas/parcelas';
import { atrasadasEm, linkDaPendencia, type Pendencia } from '../financas/pendencias';
import { brl, diaMes, lista, diasAte } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const DIAS_VENCIMENTO_PROXIMO = 3;
const MAXIMO_UM_A_UM = 3;

const INDISPONIVEL: InsightDia = {
  id: 'financas-indisponivel',
  tom: 'ruim',
  prioridade: PRIORIDADE.urgente,
  link: '/gestao-financeira',
  titulo: 'Não foi possível conferir as contas',
  texto: 'Pode haver conta ou fatura atrasada. Abra as Finanças para tentar de novo.',
};

const totalDe = (pendencias: Pendencia[]) => brl(soma(pendencias.map((p) => p.valor)));

const explicacaoSemVencimento = (p: Pendencia) =>
  `Cartão sem vencimento: contei o fim do mês (${diaMes(p.vencimento)}).`;

function avisoDaAtrasada(p: Pendencia, pessoaId: number | null): InsightDia {
  const quando = p.semVencimento ? explicacaoSemVencimento(p) : `Venceu em ${diaMes(p.vencimento)}.`;
  return {
    id: `atrasada-${p.chave}`,
    tom: 'ruim',
    prioridade: PRIORIDADE.urgente,
    link: linkDaPendencia(p, pessoaId),
    titulo: `${p.descricao} atrasada: ${brl(p.valor)}`,
    texto: `${quando} Se já pagou, marque como paga.`,
    pendencia: p,
  };
}

function avisosDasAtrasadas(atrasadas: Pendencia[], pessoaId: number | null): InsightDia[] {
  if (atrasadas.length <= MAXIMO_UM_A_UM) return atrasadas.map((p) => avisoDaAtrasada(p, pessoaId));
  return [
    {
      id: 'atrasadas',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: linkDaPendencia(atrasadas[0], pessoaId),
      titulo: `${atrasadas.length} atrasadas: ${totalDe(atrasadas)}`,
      texto: `${lista(atrasadas.map((p) => `${p.descricao} (venceu ${diaMes(p.vencimento)})`))}. Se já pagou, marque como paga.`,
    },
  ];
}

const urgenciaEm = (dias: number): Pick<InsightDia, 'tom' | 'prioridade'> =>
  dias <= 1 ? { tom: 'ruim', prioridade: PRIORIDADE.urgente } : { tom: 'info', prioridade: PRIORIDADE.acompanhamento };

function quandoVence(dias: number): string {
  if (dias === 0) return 'hoje';
  return dias === 1 ? 'amanhã' : `em ${dias} dias`;
}

function avisoDaProxima(p: Pendencia, pessoaId: number | null, agora: Date): InsightDia {
  const dias = diasAte(p.vencimento, agora);
  return {
    id: `vencendo-${p.chave}`,
    ...urgenciaEm(dias),
    link: linkDaPendencia(p, pessoaId),
    titulo: `${p.descricao} ${p.semVencimento ? 'em aberto' : `vence ${quandoVence(dias)}`}: ${brl(p.valor)}`,
    texto: p.semVencimento ? explicacaoSemVencimento(p) : `Vencimento em ${diaMes(p.vencimento)}.`,
    pendencia: p,
  };
}

function avisosDasProximas(proximas: Pendencia[], pessoaId: number | null, agora: Date): InsightDia[] {
  if (proximas.length <= MAXIMO_UM_A_UM) return proximas.map((p) => avisoDaProxima(p, pessoaId, agora));
  return [
    {
      id: 'vencendo',
      ...urgenciaEm(diasAte(proximas[0].vencimento, agora)),
      link: linkDaPendencia(proximas[0], pessoaId),
      titulo: `${proximas.length} contas vencem até ${diaMes(proximas[proximas.length - 1].vencimento)}: ${totalDe(proximas)}`,
      texto: lista(proximas.map((p) => `${p.descricao} ${diaMes(p.vencimento)} (${brl(p.valor)})`)),
    },
  ];
}

function avisosDasUltimasParcelas({ dados, mes }: FinancasHome['proximo']): InsightDia[] {
  const terminam = (dados?.parcelasCartao ?? []).filter(
    (p) => p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela,
  );
  if (terminam.length === 0) return [];
  return [
    {
      id: 'cartao-terminam',
      tom: 'bom',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/gestao-cartao',
      titulo: `Fatura cai ${brl(soma(terminam.map((p) => p.valorParcela)))} em ${MONTHS_PT[mes % 12]}`,
      texto: `Última parcela em ${MONTHS_PT[mes - 1]}: ${lista(terminam.map((p) => nomeSemMarcacao(p.nomeCompra)))}.`,
    },
  ];
}

export function avisosFinancas(f: FinancasHome, agora = new Date()): InsightDia[] {
  if (!f.temPessoa) return [];
  if (f.estado === 'erro') return [INDISPONIVEL];
  const proximas = f.pendencias.filter((p) => {
    const dias = diasAte(p.vencimento, agora);
    return dias >= 0 && dias <= DIAS_VENCIMENTO_PROXIMO;
  });
  return [
    ...avisosDasAtrasadas(atrasadasEm(f.pendencias, dateToISO(agora)), f.pessoaId),
    ...avisosDasProximas(proximas, f.pessoaId, agora),
    ...avisosDasUltimasParcelas(f.proximo),
  ];
}
