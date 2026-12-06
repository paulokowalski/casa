import { type ReactNode } from 'react';
import { Box, Skeleton } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { colors } from '../../../styles/colors';
import type { TesteVelocidade } from '../../../types/servidor';
import { Grafico } from '../HistoricoDia';
import { dataHora, ms } from '../formatos';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { DIAS_DE_VELOCIDADE, doisPorLinha, mbps, mbpsEixo } from './apoio';

function rotuloTeste(iso: string): string {
  return dataHora(iso);
}

const TESTES_RECENTES = 12;
const NOWRAP = { whiteSpace: 'nowrap' } as const;

/** Valor de um teste de velocidade; o que falhou mostra "falhou" na primeira coluna de número e traço nas outras. */
const doTeste =
  (valor: (t: TesteVelocidade) => ReactNode, mostraFalha = false) =>
  (t: TesteVelocidade): ReactNode => {
    if (t.ok) return valor(t);
    return mostraFalha ? (
      <StatusPill size="sm" tone="error" title={t.erro ?? undefined}>
        falhou
      </StatusPill>
    ) : (
      '—'
    );
  };

const COLUNAS_TESTES: DataColumn<TesteVelocidade>[] = [
  { id: 'quando', header: 'Quando', cellSx: NOWRAP, render: (t) => dataHora(t.testadoEm) },
  {
    id: 'download',
    header: 'Download',
    align: 'right',
    cellSx: { ...NOWRAP, fontWeight: 600 },
    render: doTeste((t) => mbps(t.downloadMbps), true),
  },
  { id: 'upload', header: 'Upload', align: 'right', cellSx: NOWRAP, render: doTeste((t) => mbps(t.uploadMbps)) },
  {
    id: 'latencia',
    header: 'Latência · com carga',
    align: 'right',
    cellSx: NOWRAP,
    render: doTeste((t) => `${ms(t.latenciaMs)} · ${ms(t.latenciaCargaMs)}`),
  },
];

export function Velocidade({ testes, carregando }: Readonly<{ testes: TesteVelocidade[]; carregando: boolean }>) {
  if (carregando && testes.length === 0) return <Skeleton variant="rounded" height={280} />;
  const s = colors.chart.series;
  const ok = testes.filter((t) => t.ok);
  const pontos = ok.map((t) => ({
    horario: rotuloTeste(t.testadoEm),
    download: t.downloadMbps,
    upload: t.uploadMbps,
    latencia: t.latenciaMs,
    latenciaCarga: t.latenciaCargaMs,
  }));
  const recentes = [...testes].reverse().slice(0, TESTES_RECENTES);
  return (
    <Box sx={doisPorLinha}>
      {pontos.length > 0 ? (
        <Grafico
          titulo="Velocidade"
          subtitulo={`Testes dos últimos ${DIAS_DE_VELOCIDADE} dias (a cada 4 horas) · Mbit/s`}
          pontos={pontos}
          dominio={[0, 'auto']}
          formatar={mbps}
          formatarEixo={mbpsEixo}
          comPontos
          series={[
            { chave: 'download', nome: 'Download', cor: s[0] },
            { chave: 'upload', nome: 'Upload', cor: s[4] },
          ]}
        />
      ) : (
        <SectionCard title="Velocidade">
          <EmptyState message="Nenhum teste de velocidade ainda. Ele roda a cada 4 horas." />
        </SectionCard>
      )}
      <SectionCard
        title="Últimos testes"
        subtitle="Latência com carga muito acima da normal = bufferbloat (a rede trava quando alguém baixa algo)"
        padding="flush"
      >
        {recentes.length === 0 ? (
          <Box sx={{ p: 3 }}>
            <EmptyState message="Nenhum teste ainda." compact />
          </Box>
        ) : (
          <DataTable
            ariaLabel="Últimos testes de velocidade"
            columns={COLUNAS_TESTES}
            rows={recentes}
            getRowKey={(t) => t.testadoEm}
            dense
            minWidth={520}
            rowsPerPageOptions={[]}
            defaultRowsPerPage={TESTES_RECENTES}
          />
        )}
      </SectionCard>
    </Box>
  );
}
