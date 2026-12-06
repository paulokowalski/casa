import { Alert, Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined';
import RouterOutlinedIcon from '@mui/icons-material/RouterOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { InternetAgora } from '../../../types/servidor';
import { Item, Subtitulo } from '../host/Pecas';
import { bytes, ms, pct, relativo } from '../formatos';
import { grade4, coluna, tomPing, tomDns, numeroBR } from './apoio';

export function Kpis({ i, carregando }: Readonly<{ i: InternetAgora | null; carregando: boolean }>) {
  const semDados = !i && carregando;
  const cf = i?.ping.find((p) => p.id === 'cloudflare');
  const google = i?.ping.find((p) => p.id === 'google');
  const pihole = i?.dns.find((d) => d.id === 'pihole');
  const outrosDns = i?.dns.filter((d) => d.id !== 'pihole') ?? [];
  const v = i?.velocidade;
  const perda = Math.min(cf?.perdaPct ?? 100, google?.perdaPct ?? 100);
  return (
    <Box sx={grade4}>
      <KpiCard
        label="Internet"
        icon={<PublicOutlinedIcon />}
        loading={semDados}
        tone={!i ? 'neutral' : !i.online ? 'error' : tomPing(cf)}
        value={!i ? '—' : i.online ? ms(cf?.mediaMs) : 'fora do ar'}
        footer={
          i?.online
            ? `ping Cloudflare · jitter ${ms(cf?.jitterMs)} · perda ${pct(perda, 0)}`
            : i
              ? 'sem resposta da Cloudflare nem do Google'
              : undefined
        }
      />
      <KpiCard
        label="Velocidade"
        icon={<SpeedOutlinedIcon />}
        loading={semDados}
        tone={!v ? 'neutral' : v.ok ? 'success' : 'error'}
        value={
          v?.ok ? (
            <>
              {Math.round(v.downloadMbps ?? 0)} ↓{' '}
              <Box component="span" sx={{ color: 'text.secondary' }}>
                / {Math.round(v.uploadMbps ?? 0)} ↑
              </Box>{' '}
              <Box component="span" sx={{ fontSize: '0.875rem', fontWeight: 500 }}>
                Mbit/s
              </Box>
            </>
          ) : v ? (
            'falhou'
          ) : (
            'sem teste'
          )
        }
        footer={
          v
            ? `teste ${relativo(v.testadoEm)} · latência ${ms(v.latenciaMs)}${
                v.latenciaCargaMs !== null ? ` (com carga ${ms(v.latenciaCargaMs)})` : ''
              }`
            : 'roda a cada 4 horas'
        }
      />
      <KpiCard
        label="DNS (Pi-hole)"
        icon={<DnsOutlinedIcon />}
        loading={semDados}
        tone={pihole ? tomDns(pihole.ok, pihole.tempoMs) : 'neutral'}
        value={!pihole ? '—' : pihole.ok ? ms(pihole.tempoMs) : 'falhando'}
        footer={outrosDns.map((d) => `${d.nome} ${d.ok ? ms(d.tempoMs) : 'falhou'}`).join(' · ') || undefined}
      />
      <KpiCard
        label="IP público"
        icon={<RouterOutlinedIcon />}
        loading={semDados}
        tone={i?.publico?.ip ? 'brand' : 'neutral'}
        value={
          <Box component="span" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {i?.publico?.ip ?? '—'}
          </Box>
        }
        footer={
          i?.publico
            ? [i.publico.provedor, i.publico.asn ? `AS${i.publico.asn}` : null, i.publico.cidade]
                .filter(Boolean)
                .join(' · ')
            : undefined
        }
      />
    </Box>
  );
}

export function Pings({ i }: Readonly<{ i: InternetAgora }>) {
  return (
    <SectionCard
      title="Ping"
      subtitle="10 pacotes por alvo a cada minuto · do mais perto (roteador) ao mais longe"
      padding="flush"
    >
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ pl: 3 }}>Alvo</TableCell>
            <TableCell align="right">Média</TableCell>
            <TableCell align="right">Jitter</TableCell>
            <TableCell align="right" sx={{ pr: 3 }}>
              Perda
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {i.ping.map((p) => (
            <TableRow key={p.id}>
              <TableCell sx={{ pl: 3 }}>
                <Box sx={{ fontWeight: 500 }}>{p.nome}</Box>
                <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {p.alvo}
                </Typography>
              </TableCell>
              <TableCell align="right">
                <StatusPill size="sm" tone={tomPing(p)}>
                  {p.mediaMs === null ? 'sem resposta' : ms(p.mediaMs)}
                </StatusPill>
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {ms(p.jitterMs)}
              </TableCell>
              <TableCell align="right" sx={{ pr: 3, fontVariantNumeric: 'tabular-nums' }}>
                {pct(p.perdaPct, 0)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Typography variant="caption" component="p" sx={{ px: 3, py: 1.5, borderTop: 1, borderColor: 'divider' }}>
        Lento só a partir do modem = problema na operadora. Roteador lento ou perdendo = rede da casa.
      </Typography>
    </SectionCard>
  );
}

export function Dns({ i }: Readonly<{ i: InternetAgora }>) {
  const p = i.pihole;
  return (
    <SectionCard title="DNS e Pi-hole" subtitle="Tempo para resolver google.com e o Pi-hole nas últimas 24 h">
      <Box sx={coluna}>
        {i.dns.map((d) => (
          <Item
            key={d.id}
            rotulo={`${d.nome} (${d.servidor})`}
            valor={d.ok ? ms(d.tempoMs) : 'falhou'}
            tom={tomDns(d.ok, d.tempoMs)}
          />
        ))}
        {p && !p.ok && <Alert severity="warning">Pi-hole sem resposta: {p.erro}</Alert>}
        {p?.ok && (
          <>
            <Subtitulo>Pi-hole</Subtitulo>
            <Item
              rotulo="Bloqueio de anúncios"
              valor={p.bloqueio === 'enabled' ? 'ligado' : (p.bloqueio ?? '—')}
              tom={p.bloqueio === 'enabled' ? 'success' : 'warning'}
            />
            <Item rotulo="Consultas (24 h)" valor={numeroBR(p.consultas24h)} />
            <Item rotulo="Bloqueadas" valor={`${numeroBR(p.bloqueadas24h)} (${pct(p.bloqueadasPct)})`} />
            <Item
              rotulo="Respondidas do cache · encaminhadas"
              valor={`${numeroBR(p.doCache24h)} · ${numeroBR(p.encaminhadas24h)}`}
            />
            <Item rotulo="Aparelhos usando agora" valor={numeroBR(p.clientesAtivos)} />
            <Item rotulo="Domínios na lista de bloqueio" valor={numeroBR(p.dominiosNaLista)} />
            {(p.upstreams?.length ?? 0) > 0 && <Subtitulo>Servidores que o Pi-hole consulta</Subtitulo>}
            {p.upstreams?.map((u) => (
              <Item
                key={`${u.ip}:${u.porta}`}
                rotulo={`${u.nome} · ${numeroBR(u.consultas)} consultas`}
                valor={ms(u.tempoMs)}
                tom={(u.tempoMs ?? 0) > 300 ? 'warning' : undefined}
              />
            ))}
          </>
        )}
      </Box>
    </SectionCard>
  );
}

export function Conexao({ i }: Readonly<{ i: InternetAgora }>) {
  const pub = i.publico;
  const nic = i.interface;
  return (
    <SectionCard title="Conexão" subtitle="Endereço na internet, operadora e a placa de rede do servidor">
      <Box sx={coluna}>
        <Item rotulo="IP público (IPv4)" valor={pub?.ip ?? '—'} />
        <Item
          rotulo="IPv6"
          valor={pub?.ipv6 ?? (nic?.ipv6Global ? 'sem acesso' : 'não disponível')}
          tom={pub?.ipv6 ? 'success' : 'neutral'}
          dica="O roteador não entrega IPv6 para a rede da casa"
        />
        <Item rotulo="Operadora" valor={pub?.provedor ? `${pub.provedor}${pub.asn ? ` (AS${pub.asn})` : ''}` : '—'} />
        <Item rotulo="Localização do IP" valor={[pub?.cidade, pub?.regiao].filter(Boolean).join(', ') || '—'} />
        <Item rotulo="Servidor Cloudflare mais próximo" valor={pub?.servidorCloudflare ?? '—'} />
        <Item
          rotulo="IP verificado"
          valor={relativo(pub?.verificadoEm)}
          tom={pub?.erro ? 'warning' : undefined}
          dica={pub?.erro ?? 'Consultado a cada 15 minutos'}
        />
        {nic && (
          <>
            <Subtitulo>Placa de rede ({nic.nome})</Subtitulo>
            <Item
              rotulo="Link"
              valor={
                nic.velocidadeMbps ? `${nic.velocidadeMbps.toLocaleString('pt-BR')} Mbit/s ${nic.duplex ?? ''}` : '—'
              }
              tom={nic.estado === 'up' ? ((nic.velocidadeMbps ?? 0) < 1000 ? 'warning' : 'success') : 'error'}
              dica="Abaixo de 1000 Mbit/s o cabo ou a porta limitam a velocidade"
            />
            <Item rotulo="IP na rede da casa" valor={nic.ipLocal ?? '—'} />
            <Item rotulo="Roteador" valor={nic.gateway ?? '—'} />
            <Item
              rotulo="Recebido · enviado (desde o boot)"
              valor={`${bytes(nic.recebidos)} · ${bytes(nic.enviados)}`}
            />
            <Item
              rotulo="Erros · pacotes descartados"
              valor={`${numeroBR(nic.erros)} · ${numeroBR(nic.descartados)}`}
              tom={nic.erros > 0 ? 'warning' : undefined}
            />
          </>
        )}
      </Box>
    </SectionCard>
  );
}
