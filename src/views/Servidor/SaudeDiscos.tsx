import { Skeleton, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import type { Tone } from '../../styles/tokens';
import type { ServidorDisco, SituacaoDisco } from '../../types/servidor';
import { Grade } from '../../components/ui/Grade';
import { inteiro, subtituloDoDisco, textoDoTempoLigado } from './saudeDoDisco';
import { AlertasDoDisco, Contador, Dado, DadosDoNvme, Temperatura } from './PartesDaSaude';

const SITUACAO: Record<SituacaoDisco, { rotulo: string; tom: Tone }> = {
  boa: { rotulo: 'Saudável', tom: 'success' },
  atencao: { rotulo: 'Atenção', tom: 'warning' },
  critica: { rotulo: 'Crítico', tom: 'error' },
};

function CartaoDisco({ disco }: Readonly<{ disco: ServidorDisco }>) {
  const s = disco.saude;
  const sit = s ? SITUACAO[s.situacao] : null;
  return (
    <SectionCard
      title={disco.nome}
      subtitle={subtituloDoDisco(disco)}
      action={
        sit ? <StatusPill tone={sit.tom}>{sit.rotulo}</StatusPill> : <StatusPill tone="neutral">Sem SMART</StatusPill>
      }
    >
      <Stack spacing={1.25}>
        {!s ? (
          <Typography variant="caption">
            Este disco não informa SMART (ex.: memória eMMC) ou a leitura do host não está ativa.
          </Typography>
        ) : (
          <>
            {s.alertas.length > 0 && <AlertasDoDisco alertas={s.alertas} />}
            {s.alertas.length === 0 && <Typography variant="caption">Nenhum sinal de problema no SMART.</Typography>}

            <Temperatura disco={disco} s={s} />

            <Stack spacing={0.5} sx={{ pt: 1, borderTop: 1, borderColor: 'divider' }}>
              {s.aprovado !== null && (
                <Dado
                  rotulo="Autoteste SMART"
                  valor={s.aprovado ? 'aprovado' : 'reprovado'}
                  tom={s.aprovado ? 'success' : 'error'}
                />
              )}
              {s.horasLigado !== null && <Dado rotulo="Tempo ligado" valor={textoDoTempoLigado(s.horasLigado)} />}
              {s.vezesLigado !== null && <Dado rotulo="Vezes ligado" valor={inteiro(s.vezesLigado)} />}
              <Contador rotulo="Setores realocados" valor={s.setoresRealocados} tomSeMaior="warning" />
              <Contador rotulo="Setores pendentes" valor={s.setoresPendentes} tomSeMaior="error" />
              <Contador rotulo="Setores ilegíveis" valor={s.setoresIrrecuperaveis} tomSeMaior="error" />
              <Contador rotulo="Erros não corrigidos" valor={s.errosNaoCorrigidos} tomSeMaior="warning" />
              <Contador rotulo="Erros de cabo (CRC)" valor={s.errosComunicacao} tomSeMaior="neutral" />
              {s.ciclosCabeca !== null && <Dado rotulo="Ciclos da cabeça" valor={inteiro(s.ciclosCabeca)} />}
              {s.nvme && <DadosDoNvme nvme={s.nvme} />}
            </Stack>
            {s.lidoEm && disco.estadoTemperatura === 'repouso' && (
              <Typography variant="caption">
                Disco em repouso: dados da última leitura, em{' '}
                {new Date(s.lidoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
              </Typography>
            )}
          </>
        )}
      </Stack>
    </SectionCard>
  );
}

export function SaudeDiscos({ discos, carregando }: Readonly<{ discos: ServidorDisco[]; carregando: boolean }>) {
  if (carregando && discos.length === 0) return <Skeleton variant="rounded" height={260} />;
  if (discos.length === 0) return <EmptyState message="Nenhum disco medido." compact />;
  return (
    <Grade colunas={{ xs: 1, md: 2, xl: 3 }} sx={{ gap: { xs: 2, md: 2.5 } }}>
      {discos.map((d) => (
        <CartaoDisco key={d.nome} disco={d} />
      ))}
    </Grade>
  );
}
