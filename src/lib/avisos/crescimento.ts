import type { Compromisso, Resumo as ResumoCrianca } from '../../types/crescimento';
import { asHoras, diaMes, plural, diasAte } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

const DIAS_LEMBRETE_CONSULTA = 7;
const DIAS_LEMBRETE_VACINA = 7;

export interface CriancaDoAviso {
  nome: string;
  podeEditar: boolean;
  resumo: ResumoCrianca;
  vacinas: Compromisso[];
}

const contarDoses = (vacinas: Compromisso[]) => vacinas.reduce((total, v) => total + v.referencias.length, 0);

const linkDasConsultas = (criancaId: string) => `/crescimento?c=${criancaId}&aba=consultas`;

const linkDasVacinas = (criancaId: string) => `/crescimento?c=${criancaId}&aba=vacinas`;

function textoDasDoses(vacinas: Compromisso, doses: number, mesmoDia: boolean): string {
  const data = diaMes(vacinas.data);
  if (doses === 1) return `${vacinas.detalhe ?? vacinas.titulo}, prevista para ${data}.`;
  if (mesmoDia) return `Previstas para ${data}.`;
  return `A mais antiga estava prevista para ${data}. Se já tomou, registre em Vacinas.`;
}

function avisoDasAtrasadas(primeiroNome: string, criancaId: string, atrasadas: Compromisso[]): InsightDia[] {
  if (atrasadas.length === 0) return [];
  const maisAntiga = atrasadas[0];
  const doses = contarDoses(atrasadas);
  return [
    {
      id: `crescimento-vacinas-${criancaId}`,
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: linkDasVacinas(criancaId),
      titulo: `${primeiroNome}: ${doses === 1 ? 'vacina atrasada' : `${doses} vacinas atrasadas`}`,
      texto: textoDasDoses(maisAntiga, doses, false),
    },
  ];
}

function prazoDaVacina(dias: number): string {
  if (dias <= 0) return 'para tomar agora';
  return dias === 1 ? 'amanhã' : `em ${dias} dias`;
}

function avisoDaProxima(primeiroNome: string, criancaId: string, noPrazo: Compromisso[], agora: Date): InsightDia[] {
  const proxima = noPrazo.find((v) => diasAte(v.data, agora) <= DIAS_LEMBRETE_VACINA);
  if (!proxima) return [];
  const doses = proxima.referencias.length;
  const dias = diasAte(proxima.data, agora);
  const oQue = doses === 1 ? 'vacina' : `${doses} vacinas`;
  return [
    {
      id: `crescimento-vacinas-proximas-${criancaId}`,
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: linkDasVacinas(criancaId),
      titulo: `${primeiroNome}: ${oQue} ${prazoDaVacina(dias)}`,
      texto: textoDasDoses(proxima, doses, dias >= 0),
    },
  ];
}

function avisosDasVacinas(primeiroNome: string, criancaId: string, vacinas: Compromisso[], agora: Date): InsightDia[] {
  const porData = [...vacinas].sort((a, b) => a.data.localeCompare(b.data));
  return [
    ...avisoDasAtrasadas(
      primeiroNome,
      criancaId,
      porData.filter((v) => v.atrasado),
    ),
    ...avisoDaProxima(
      primeiroNome,
      criancaId,
      porData.filter((v) => !v.atrasado),
      agora,
    ),
  ];
}

function prazoDaConsulta(dias: number): string {
  if (dias === 0) return 'hoje';
  return dias === 1 ? 'amanhã' : `em ${dias} dias`;
}

function avisoDaProximaConsulta(primeiroNome: string, resumo: ResumoCrianca, agora: Date): InsightDia[] {
  const { criancaId, proximaConsulta, horaDaProximaConsulta } = resumo;
  if (!proximaConsulta) return [];
  const dias = diasAte(proximaConsulta, agora);
  if (dias < 0 || dias > DIAS_LEMBRETE_CONSULTA) return [];
  const estaPerto = dias <= 1;
  return [
    {
      id: `crescimento-consulta-${criancaId}`,
      tom: estaPerto ? 'ruim' : 'info',
      prioridade: estaPerto ? PRIORIDADE.urgente : PRIORIDADE.acompanhamento,
      link: linkDasConsultas(criancaId),
      titulo: `Consulta de ${primeiroNome} ${prazoDaConsulta(dias)}${asHoras(horaDaProximaConsulta)}`,
      texto: `Marcada para ${diaMes(proximaConsulta)}.`,
    },
  ];
}

function avisosDasConsultas(
  primeiroNome: string,
  podeEditar: boolean,
  resumo: ResumoCrianca,
  agora: Date,
): InsightDia[] {
  const { criancaId, consultaSemRegistro } = resumo;
  const proxima = avisoDaProximaConsulta(primeiroNome, resumo, agora);
  if (!consultaSemRegistro || !podeEditar) return proxima;
  return [
    ...proxima,
    {
      id: `crescimento-consulta-passou-${criancaId}-${consultaSemRegistro}`,
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: linkDasConsultas(criancaId),
      titulo: `A consulta de ${primeiroNome} de ${diaMes(consultaSemRegistro)} aconteceu?`,
      texto: 'Registre no diário, remarque ou diga que não aconteceu.',
    },
  ];
}

export function avisosCrescimento(criancas: CriancaDoAviso[], agora = new Date()): InsightDia[] {
  const out: InsightDia[] = [];
  criancas.forEach(({ nome, podeEditar, resumo, vacinas }) => {
    const primeiro = nome.trim().split(/\s+/)[0];
    out.push(...avisosDasVacinas(primeiro, resumo.criancaId, vacinas, agora));
    out.push(...avisosDasConsultas(primeiro, podeEditar, resumo, agora));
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
