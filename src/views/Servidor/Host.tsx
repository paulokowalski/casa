import { Alert, Box, Skeleton, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import type { EventoServidor, ServidorHost } from '../../types/servidor';
import { verificacaoDosAlertasEmDia } from '../../lib/servidor';
import { dataHora, relativo, tomIdadeBackup } from './formatos';
import { Secoes } from '../../components/ui/Coluna';
import { grade, coluna } from './host/apoio';
import { Item, Subtitulo, ListaEventos } from './host/Pecas';
import { Servicos, Montagens, Atualizacoes } from './host/Sistema';
import { Docker, Kernel, Ssh } from './host/ManutencaoDoHost';

function horas(seg: number | null): string {
  if (seg === null) return 'sem cópia';
  const h = seg / 3600;
  return h < 1 ? `${Math.round(seg / 60)} min` : `${h.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`;
}

function Backup({ h }: Readonly<{ h: ServidorHost }>) {
  const ult = h.backup.ultimaExecucao;
  const duracao =
    ult.inicio && ult.fim ? Math.round((new Date(ult.fim).getTime() - new Date(ult.inicio).getTime()) / 60000) : null;
  return (
    <SectionCard title="Backup" subtitle="Idade do último snapshot em cada cópia (roda 1x por dia)">
      <Box sx={coluna}>
        {h.backup.repositorios.map((r) => (
          <Item
            key={r.nome}
            rotulo={`${r.nome}${r.montado === false ? ' (desmontado)' : ''}`}
            valor={`${horas(r.idadeSegundos)}${r.snapshots !== null ? ` · ${r.snapshots} snapshots` : ''}`}
            tom={r.montado === false ? 'error' : tomIdadeBackup(r.idadeSegundos)}
            dica={r.ultimoSnapshot ? `Último: ${dataHora(r.ultimoSnapshot)}` : undefined}
          />
        ))}
        <Subtitulo>Última execução</Subtitulo>
        <Item
          rotulo={ult.rodandoAgora ? 'Rodando agora' : dataHora(ult.fim)}
          valor={ult.rodandoAgora ? 'em andamento' : ult.sucesso ? 'sem falhas' : `${ult.falhas ?? '?'} falha(s)`}
          tom={ult.rodandoAgora ? 'info' : ult.sucesso ? 'success' : 'error'}
          dica={duracao !== null ? `Durou ${duracao} min` : undefined}
        />
        <Item
          rotulo="Próxima"
          valor={`${dataHora(h.backup.proximaExecucao)} (${relativo(h.backup.proximaExecucao)})`}
        />
      </Box>
    </SectionCard>
  );
}

function SemAlertas({ emDia }: Readonly<{ emDia: boolean }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <StatusPill tone={emDia ? 'success' : 'warning'}>
        {emDia ? 'Nenhum problema' : 'Sem verificação recente'}
      </StatusPill>
      <Typography variant="caption">
        {emDia
          ? 'containers, serviços, discos, sites, DNS, temperatura e backup ok'
          : 'não dá para dizer se há problema agora'}
      </Typography>
    </Stack>
  );
}

function Alertas({ h }: Readonly<{ h: ServidorHost }>) {
  const { alertados, pendentes, verificadoEm } = h.alertas;
  return (
    <SectionCard
      title="Alertas do monitor"
      subtitle={`Os mesmos do Telegram · verificado ${relativo(verificadoEm)} (a cada 15 min)`}
    >
      {alertados.length === 0 && pendentes.length === 0 ? (
        <SemAlertas emDia={verificacaoDosAlertasEmDia(h)} />
      ) : (
        <Box sx={coluna}>
          {alertados.map((a) => (
            <Alert key={a} severity="error" sx={{ py: 0 }}>
              {a}
            </Alert>
          ))}
          {pendentes.map((a) => (
            <Alert key={a} severity="warning" sx={{ py: 0 }}>
              {a} <em>(aguardando confirmação)</em>
            </Alert>
          ))}
        </Box>
      )}
    </SectionCard>
  );
}

interface HostProps {
  host: ServidorHost | null;
  carregando: boolean;
  eventos: EventoServidor[] | null;
  erroEventos: string | null;
  onLerEventos: () => void;
}

export function Host({ host, carregando, eventos, erroEventos, onLerEventos }: Readonly<HostProps>) {
  if (!host && carregando) return <Skeleton variant="rounded" height={320} />;
  if (!host) {
    return (
      <EmptyState message="Status do host indisponível (timer casa-monitor-host parado ou MONITOR_HOST_ARQUIVO vazio)." />
    );
  }
  return (
    <Secoes>
      {host.desatualizado && (
        <Alert severity="warning">
          O status do host não é atualizado desde {dataHora(host.lidoEm)}. Verifique o timer: systemctl status
          casa-monitor-host.timer
        </Alert>
      )}
      <Box sx={grade}>
        <Alertas h={host} />
        <Backup h={host} />
        <Servicos h={host} />
        <Montagens h={host} />
        <Atualizacoes h={host} />
        <Docker h={host} />
        <Kernel h={host} />
        <Ssh h={host} />
      </Box>
      <SectionCard
        title="Eventos"
        subtitle="Últimos 7 dias: backups, alertas, quedas, discos, containers, logins, acessos pela VPN e boots"
      >
        <ListaEventos
          eventos={eventos}
          vazio="Nenhum evento registrado nos últimos 7 dias."
          erro={erroEventos}
          tentar={onLerEventos}
        />
      </SectionCard>
    </Secoes>
  );
}
