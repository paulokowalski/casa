import type { InternetAgora, ServidorHost, TesteVelocidade } from '../../../types/servidor';
import { pct, plural, lista, horasDesde } from './comum';
import { PRIORIDADE } from '../../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../../types/avisos';

const HORAS_BACKUP_ATRASADO = 28;
const QUEDA_INTERNET = 0.2;

export function avisosServidor(h: ServidorHost | null): InsightDia[] {
  if (!h) return [];
  const link = '/servidor';
  const problemas = [...h.alertas.alertados, ...h.alertas.pendentes];
  if (problemas.length > 0) {
    return [
      {
        id: 'servidor-alertas',
        icone: 'servidor',
        tom: 'ruim',
        prioridade: PRIORIDADE.urgente,
        link,
        titulo: `Servidor com ${problemas.length} ${plural(problemas.length, 'alerta', 'alertas')}`,
        texto: lista(problemas),
      },
    ];
  }

  const out: InsightDia[] = [];
  const falhas: string[] = [];
  if (h.desatualizado) falhas.push('o monitor do servidor parou de enviar dados');
  const exec = h.backup.ultimaExecucao;
  if (exec.fim && !exec.rodandoAgora && !exec.sucesso) falhas.push('o último backup falhou');
  const atrasados = h.backup.repositorios.filter(
    (r) => r.idadeSegundos !== null && r.idadeSegundos / 3600 > HORAS_BACKUP_ATRASADO,
  );
  if (atrasados.length > 0) falhas.push(`backup atrasado em ${lista(atrasados.map((r) => r.nome))}`);
  if (h.unidadesFalhas.length > 0) falhas.push(`serviço com falha: ${lista(h.unidadesFalhas)}`);
  const desmontados = h.montagens.discos.filter((d) => !d.montado || d.somenteLeitura);
  if (desmontados.length > 0) falhas.push(`disco fora do ar ou só leitura: ${lista(desmontados.map((d) => d.ponto))}`);
  if (falhas.length > 0) {
    out.push({
      id: 'servidor-falhas',
      icone: 'servidor',
      tom: 'ruim',
      prioridade: PRIORIDADE.urgente,
      link,
      titulo: falhas.length === 1 ? 'Problema no servidor' : `${falhas.length} problemas no servidor`,
      texto: `${falhas.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()),
    });
  }

  const seg = h.atualizacoes.pacotesSeguranca;
  if (seg > 0 || h.atualizacoes.reinicioNecessario) {
    out.push({
      id: 'servidor-atualizacoes',
      icone: 'servidor',
      tom: 'info',
      prioridade: PRIORIDADE.acompanhamento,
      link,
      titulo:
        seg > 0
          ? `${seg} ${plural(seg, 'atualização', 'atualizações')} de segurança no servidor`
          : 'Servidor precisa reiniciar',
      texto: h.atualizacoes.reinicioNecessario
        ? 'Uma atualização pede reinício para valer.'
        : 'Aplique quando puder para manter o servidor protegido.',
    });
  }
  return out;
}

export function avisosInternet(
  agora: InternetAgora | null,
  testes: TesteVelocidade[],
  instante = Date.now(),
): InsightDia[] {
  const link = '/servidor';
  if (agora && !agora.desatualizado && !agora.online) {
    return [
      {
        id: 'internet-fora',
        icone: 'internet',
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
        icone: 'internet',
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
      icone: 'internet',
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
