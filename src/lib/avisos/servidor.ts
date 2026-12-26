import type { InternetAgora, PrevisaoDeDisco, ServidorHost, TesteVelocidade } from '../../types/servidor';
import { pct, plural, lista, horasDesde } from './comum';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { discosEnchendo, textoDoEnchimento, verificacaoDosAlertasEmDia } from '../servidor';
import type { InsightDia } from '../../types/avisos';

const ABA_SISTEMA = '/servidor?aba=sistema';
const HORAS_BACKUP_ATRASADO = 28;
const QUEDA_INTERNET = 0.2;

const BACKUP_PARADO = /^backup não roda há mais de/;
const COPIA_ATRASADA = /^cópia do backup \((.+)\) não atualiza há mais de/;

const semEspacosNemMaiusculas = (nome: string) => nome.replace(/\s/g, '').toLowerCase();

function backupAtrasadoNosAlertas(nome: string, alertas: string[]): boolean {
  return alertas.some((alerta) => {
    const copia = COPIA_ATRASADA.exec(alerta)?.[1];
    return (
      BACKUP_PARADO.test(alerta) ||
      (copia !== undefined && semEspacosNemMaiusculas(copia) === semEspacosNemMaiusculas(nome))
    );
  });
}

function avisoDosAlertas({ alertados, pendentes }: ServidorHost['alertas']): InsightDia[] {
  const problemas = [...alertados, ...pendentes];
  if (problemas.length === 0) return [];
  return [
    {
      id: 'servidor-alertas',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: ABA_SISTEMA,
      titulo: `Servidor com ${problemas.length} ${plural(problemas.length, 'alerta', 'alertas')}`,
      texto: lista(problemas),
    },
  ];
}

function falhasForaDosAlertas(h: ServidorHost): string[] {
  const alertas = [...h.alertas.alertados, ...h.alertas.pendentes];
  const falhas: string[] = [];
  if (h.desatualizado) falhas.push('o monitor do servidor parou de enviar dados');
  else if (!verificacaoDosAlertasEmDia(h)) falhas.push('a verificação dos alertas parou');
  const exec = h.backup.ultimaExecucao;
  if (exec.fim && !exec.rodandoAgora && !exec.sucesso) falhas.push('o último backup falhou');
  const atrasados = h.backup.repositorios.filter(
    (r) =>
      r.idadeSegundos !== null &&
      r.idadeSegundos / 3600 > HORAS_BACKUP_ATRASADO &&
      !backupAtrasadoNosAlertas(r.nome, alertas),
  );
  if (atrasados.length > 0) falhas.push(`backup atrasado em ${lista(atrasados.map((r) => r.nome))}`);
  const unidades = h.unidadesFalhas.filter((u) => !alertas.includes(`serviço parado: ${u.replace(/\.service$/, '')}`));
  if (unidades.length > 0) falhas.push(`serviço com falha: ${lista(unidades)}`);
  const desmontados = h.montagens.discos.filter(
    (d) => d.somenteLeitura || (!d.montado && !alertas.includes(`disco não montado: ${d.ponto}`)),
  );
  if (desmontados.length > 0) falhas.push(`disco fora do ar ou só leitura: ${lista(desmontados.map((d) => d.ponto))}`);
  return falhas;
}

function avisoDasFalhas(h: ServidorHost): InsightDia[] {
  const falhas = falhasForaDosAlertas(h);
  if (falhas.length === 0) return [];
  return [
    {
      id: 'servidor-falhas',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link: ABA_SISTEMA,
      titulo: falhas.length === 1 ? 'Problema no servidor' : `${falhas.length} problemas no servidor`,
      texto: `${falhas.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()),
    },
  ];
}

function avisoDosDiscosEnchendo(previsoes: PrevisaoDeDisco[]): InsightDia[] {
  const enchendo = discosEnchendo(previsoes);
  if (enchendo.length === 0) return [];
  return [
    {
      id: 'servidor-disco-enchendo',
      tom: 'ruim',
      prioridade: PRIORIDADE.acompanhamento,
      link: '/servidor?aba=discos',
      titulo: enchendo.length === 1 ? 'Disco enchendo no servidor' : `${enchendo.length} discos enchendo no servidor`,
      texto: `${lista(enchendo.map(textoDoEnchimento))}, no ritmo dos últimos 30 dias.`,
    },
  ];
}

function avisoDasAtualizacoes({ pacotesSeguranca, reinicioNecessario }: ServidorHost['atualizacoes']): InsightDia[] {
  if (pacotesSeguranca <= 0 && !reinicioNecessario) return [];
  return [
    {
      id: 'servidor-atualizacoes',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link: ABA_SISTEMA,
      titulo:
        pacotesSeguranca > 0
          ? `${pacotesSeguranca} ${plural(pacotesSeguranca, 'atualização', 'atualizações')} de segurança no servidor`
          : 'Servidor precisa reiniciar',
      texto: reinicioNecessario
        ? 'Uma atualização pede reinício para valer.'
        : 'Aplique quando puder para manter o servidor protegido.',
    },
  ];
}

export function avisosServidor(h: ServidorHost | null, previsoes: PrevisaoDeDisco[] = []): InsightDia[] {
  return [
    ...(h ? [...avisoDosAlertas(h.alertas), ...avisoDasFalhas(h)] : []),
    ...avisoDosDiscosEnchendo(previsoes),
    ...(h ? avisoDasAtualizacoes(h.atualizacoes) : []),
  ];
}

export function avisosInternet(
  agora: InternetAgora | null,
  testes: TesteVelocidade[],
  instante = Date.now(),
): InsightDia[] {
  const link = '/servidor?aba=internet';
  if (agora && !agora.desatualizado && !agora.online) {
    return [
      {
        id: 'internet-fora',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link,
        titulo: 'Internet fora do ar',
        texto: 'O servidor não está conseguindo chegar à internet agora.',
      },
    ];
  }
  const ok = testes.filter((t) => t.ok && t.downloadMbps !== null);
  const media = (ts: TesteVelocidade[]) => ts.reduce((s, t) => s + (t.downloadMbps ?? 0), 0) / ts.length;
  const semana = ok.filter((t) => horasDesde(t.testadoEm, instante) <= 7 * 24);
  const anterior = ok.filter((t) => {
    const h = horasDesde(t.testadoEm, instante);
    return h > 7 * 24 && h <= 14 * 24;
  });
  if (semana.length === 0) return [];
  const atual = media(semana);
  const mbps = `${Math.round(atual)} Mbps`;
  if (anterior.length === 0) {
    return [
      {
        id: 'internet-semana',
        tom: 'neutro',
        prioridade: PRIORIDADE.curiosidade,
        link,
        titulo: `Internet com ${mbps} de média na semana`,
        texto: `${semana.length} ${plural(semana.length, 'teste', 'testes')} de velocidade nos últimos 7 dias.`,
      },
    ];
  }
  const antes = media(anterior);
  const variacao = atual / antes - 1;
  const caiu = variacao <= -QUEDA_INTERNET;
  return [
    {
      id: 'internet-semana',
      tom: caiu ? 'ruim' : variacao >= 0 ? 'bom' : 'neutro',
      prioridade: caiu ? PRIORIDADE.acompanhamento : PRIORIDADE.curiosidade,
      link,
      titulo: caiu
        ? `Internet ${pct(variacao)} mais lenta esta semana`
        : `Internet estável: ${mbps} de média na semana`,
      texto: `Download médio de ${mbps} contra ${Math.round(antes)} Mbps na semana anterior.`,
    },
  ];
}
