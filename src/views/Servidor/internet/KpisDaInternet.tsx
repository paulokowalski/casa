import { Box } from '@mui/material';
import PublicOutlinedIcon from '@mui/icons-material/PublicOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined';
import RouterOutlinedIcon from '@mui/icons-material/RouterOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import type { InternetAgora, TesteVelocidade } from '../../../types/servidor-internet';
import { ms } from '../formatos';
import { grade4, tomPing, tomDns } from './apoio';
import { rodapeDaInternet, rodapeDaVelocidade, rodapeDoIpPublico } from './textosDaInternet';

function ValorDaVelocidade({ v }: Readonly<{ v: TesteVelocidade | null | undefined }>) {
  if (!v) return <>sem teste</>;
  if (!v.ok) return <>falhou</>;
  return (
    <>
      {Math.round(v.downloadMbps ?? 0)} ↓{' '}
      <Box component="span" sx={{ color: 'text.secondary' }}>
        / {Math.round(v.uploadMbps ?? 0)} ↑
      </Box>{' '}
      <Box component="span" sx={{ fontSize: '0.875rem', fontWeight: 500 }}>
        Mbit/s
      </Box>
    </>
  );
}

export function Kpis({ i, carregando }: Readonly<{ i: InternetAgora | null; carregando: boolean }>) {
  const semDados = !i && carregando;
  const cf = i?.ping.find((p) => p.id === 'cloudflare');
  const pihole = i?.dns.find((d) => d.id === 'pihole');
  const outrosDns = i?.dns.filter((d) => d.id !== 'pihole') ?? [];
  const v = i?.velocidade;
  return (
    <Box sx={grade4}>
      <KpiCard
        label="Internet"
        icon={<PublicOutlinedIcon />}
        loading={semDados}
        tone={!i ? 'neutral' : !i.online ? 'error' : tomPing(cf)}
        value={!i ? '—' : i.online ? ms(cf?.mediaMs) : 'fora do ar'}
        footer={rodapeDaInternet(i)}
      />
      <KpiCard
        label="Velocidade"
        icon={<SpeedOutlinedIcon />}
        loading={semDados}
        tone={!v ? 'neutral' : v.ok ? 'success' : 'error'}
        value={<ValorDaVelocidade v={v} />}
        footer={rodapeDaVelocidade(v)}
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
        footer={rodapeDoIpPublico(i?.publico)}
      />
    </Box>
  );
}
