import { type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { colors } from '../../../styles/colors';
import type { InternetDia } from '../../../types/servidor';
import { Grafico } from '../HistoricoDia';
import { minutosLegivel, ms, pct } from '../formatos';
import { Grade } from '../../../components/ui/Grade';
import { doisPorLinha, mbps, msEixo, pctEixo } from './apoio';

function Total({ rotulo, valor }: Readonly<{ rotulo: string; valor: ReactNode }>) {
  return (
    <Box>
      <Typography variant="caption" component="p">
        {rotulo}
      </Typography>
      <Box sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{valor}</Box>
    </Box>
  );
}

export function ResumoDia({ dia }: Readonly<{ dia: InternetDia }>) {
  const r = dia.resumo;
  const nenhum = (min: number) => (min === 0 ? 'nenhum minuto' : minutosLegivel(min));
  return (
    <SectionCard title="Resumo do dia" subtitle={`${r.amostras.toLocaleString('pt-BR')} medições de 1 minuto`}>
      <Grade colunas={2} sx={{ gap: 1.5, fontSize: '0.8125rem' }}>
        <Total
          rotulo="Internet fora"
          valor={
            <StatusPill size="sm" tone={r.minutosOffline === 0 ? 'success' : 'error'}>
              {nenhum(r.minutosOffline)}
            </StatusPill>
          }
        />
        <Total
          rotulo="Minutos com perda de pacotes"
          valor={
            <StatusPill size="sm" tone={r.minutosComPerda === 0 ? 'success' : 'warning'}>
              {nenhum(r.minutosComPerda)}
            </StatusPill>
          }
        />
        <Total
          rotulo="Ping Cloudflare mín · média · pico"
          valor={`${ms(r.ping.min)} · ${ms(r.ping.media)} · ${ms(r.ping.max)}`}
        />
        <Total rotulo="Jitter médio · perda média" valor={`${ms(r.jitterMedio)} · ${pct(r.perdaMedia)}`} />
        <Total rotulo="Roteador · modem (média)" valor={`${ms(r.roteadorMedio)} · ${ms(r.modemMedio)}`} />
        <Total rotulo="Google (média)" valor={ms(r.googleMedio)} />
        <Total
          rotulo="DNS Pi-hole · Cloudflare (média)"
          valor={`${ms(r.dnsPiholeMedio)} · ${ms(r.dnsCloudflareMedio)}`}
        />
        <Total rotulo="Pi-hole falhando" valor={nenhum(r.minutosDnsFalhando)} />
        <Total
          rotulo={`Download ${r.testes > 0 ? `(${r.testes} teste${r.testes > 1 ? 's' : ''})` : ''} mín · média · máx`}
          valor={r.testes > 0 ? `${mbps(r.download.min)} · ${mbps(r.download.media)} · ${mbps(r.download.max)}` : '—'}
        />
        <Total
          rotulo="Upload mín · média · máx"
          valor={r.testes > 0 ? `${mbps(r.upload.min)} · ${mbps(r.upload.media)} · ${mbps(r.upload.max)}` : '—'}
        />
        <Total
          rotulo="IPs públicos no dia"
          valor={r.ipsPublicos > 1 ? `${r.ipsPublicos} (o IP mudou)` : String(r.ipsPublicos)}
        />
      </Grade>
    </SectionCard>
  );
}

export function Graficos({ dia }: Readonly<{ dia: InternetDia }>) {
  const s = colors.chart.series;
  return (
    <Box sx={doisPorLinha}>
      <Grafico
        titulo="Ping"
        subtitulo="Média a cada 5 minutos · roteador e modem são a rede da casa"
        pontos={dia.serie}
        formatar={(v) => ms(v)}
        formatarEixo={msEixo}
        series={[
          { chave: 'roteadorMs', nome: 'Roteador', cor: s[2] },
          { chave: 'modemMs', nome: 'Modem', cor: s[6] },
          { chave: 'cloudflareMs', nome: 'Cloudflare', cor: s[0] },
          { chave: 'cloudflareMaxMs', nome: 'Cloudflare (pior)', cor: s[1], tracejada: true },
          { chave: 'googleMs', nome: 'Google', cor: s[4] },
        ]}
      />
      <Grafico
        titulo="Perda de pacotes e quedas"
        subtitulo="% de pacotes perdidos até a internet · % do tempo fora do ar"
        pontos={dia.serie}
        dominio={[0, 'auto']}
        formatar={(v) => pct(v)}
        formatarEixo={pctEixo}
        series={[
          { chave: 'perdaPct', nome: 'Perda', cor: s[3] },
          { chave: 'offlinePct', nome: 'Fora do ar', cor: s[5] },
        ]}
      />
      <Grafico
        titulo="Jitter"
        subtitulo="Variação do ping até a Cloudflare · acima de 30 ms atrapalha chamadas de vídeo e jogos"
        pontos={dia.serie}
        limite={30}
        formatar={(v) => ms(v)}
        formatarEixo={msEixo}
        series={[{ chave: 'jitterMs', nome: 'Jitter', cor: s[7] }]}
      />
      <Grafico
        titulo="DNS"
        subtitulo="Tempo para resolver um nome · Pi-hole (com cache) e direto nos servidores públicos"
        pontos={dia.serie}
        formatar={(v) => ms(v)}
        formatarEixo={msEixo}
        series={[
          { chave: 'dnsPiholeMs', nome: 'Pi-hole', cor: s[0] },
          { chave: 'dnsCloudflareMs', nome: 'Cloudflare', cor: s[2] },
          { chave: 'dnsGoogleMs', nome: 'Google', cor: s[4] },
        ]}
      />
    </Box>
  );
}
