import { Box, Typography } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { colors } from '../../../styles/colors';
import type { ResumoPihole } from '../../../types/pihole';
import { Grafico } from '../Grafico';
import { Item } from '../host/Pecas';
import { ms, pct } from '../formatos';
import { coluna, grade3, grade4, numeroBR, rotuloSituacao } from './rotulos';
import { ordenado, rodapeDoBloqueio, textoBloqueio, tomBloqueio, tomDoServidorDns } from './bloqueioDoPihole';

export function Kpis({ r, carregando }: Readonly<{ r: ResumoPihole | null; carregando: boolean }>) {
  const semDados = !r && carregando;
  const b = r?.bloqueio;
  return (
    <Box sx={grade4}>
      <KpiCard
        label="Bloqueio de anúncios"
        icon={<ShieldOutlinedIcon />}
        loading={semDados}
        tone={tomBloqueio(b)}
        value={b ? textoBloqueio(b) : '—'}
        footer={rodapeDoBloqueio(r)}
      />
      <KpiCard
        label="Consultas (24 h)"
        icon={<QueryStatsOutlinedIcon />}
        loading={semDados}
        tone="brand"
        value={r ? numeroBR(r.consultas.total) : '—'}
        footer={
          r
            ? `${r.consultas.porSegundo.toLocaleString('pt-BR')} por segundo · ${numeroBR(r.consultas.dominiosUnicos)} domínios`
            : undefined
        }
      />
      <KpiCard
        label="Bloqueadas (24 h)"
        icon={<BlockOutlinedIcon />}
        loading={semDados}
        tone="violet"
        value={r ? pct(r.consultas.pctBloqueadas) : '—'}
        footer={r ? `${numeroBR(r.consultas.bloqueadas)} consultas bloqueadas` : undefined}
      />
      <KpiCard
        label="Aparelhos usando"
        icon={<DevicesOutlinedIcon />}
        loading={semDados}
        tone="info"
        value={r ? numeroBR(r.clientes.ativos) : '—'}
        footer={r ? `${numeroBR(r.clientes.total)} aparelhos já vistos` : undefined}
      />
    </Box>
  );
}

function hhmm(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function GraficoConsultas({ r }: Readonly<{ r: ResumoPihole }>) {
  const s = colors.chart.series;
  const pontos = r.historico.map((p) => ({
    horario: hhmm(p.hora),
    total: p.total,
    bloqueadas: p.bloqueadas,
    doCache: p.doCache,
  }));
  return (
    <Grafico
      titulo="Consultas nas últimas 24 h"
      subtitulo="Blocos de 10 minutos · total, bloqueadas e respondidas do cache"
      pontos={pontos}
      dominio={[0, 'auto']}
      formatar={(v) => numeroBR(v)}
      series={[
        { chave: 'total', nome: 'Total', cor: s[0] },
        { chave: 'bloqueadas', nome: 'Bloqueadas', cor: s[3] },
        { chave: 'doCache', nome: 'Do cache', cor: s[4], tracejada: true },
      ]}
    />
  );
}

export function Detalhes({ r }: Readonly<{ r: ResumoPihole }>) {
  const total = Math.max(1, r.consultas.total);
  return (
    <Box sx={grade3}>
      <SectionCard title="Para onde vão as consultas" subtitle="Servidores DNS que o Pi-hole consulta (24 h)">
        <Box sx={coluna}>
          {r.servidoresDns.length === 0 && <Typography variant="caption">Nenhuma consulta encaminhada.</Typography>}
          {r.servidoresDns.map((u) => (
            <Item
              key={`${u.ip}:${u.porta}`}
              rotulo={`${u.nome ?? u.ip ?? '—'} · ${numeroBR(u.consultas)}`}
              valor={u.porta === null ? '—' : ms(u.tempoMs)}
              tom={tomDoServidorDns(u)}
            />
          ))}
        </Box>
      </SectionCard>
      <SectionCard title="Como foram respondidas" subtitle="Situação das consultas (24 h)">
        <Box sx={coluna}>
          {ordenado(r.situacoes).map(([s, n]) => (
            <Item key={s} rotulo={rotuloSituacao(s)} valor={`${numeroBR(n)} · ${pct((n / total) * 100)}`} />
          ))}
        </Box>
      </SectionCard>
      <SectionCard title="Tipos de consulta" subtitle="A = IPv4, AAAA = IPv6, HTTPS = atalhos de conexão (24 h)">
        <Box sx={coluna}>
          {ordenado(r.tipos).map(([t, n]) => (
            <Item key={t} rotulo={t} valor={`${numeroBR(n)} · ${pct((n / total) * 100)}`} />
          ))}
        </Box>
      </SectionCard>
    </Box>
  );
}
