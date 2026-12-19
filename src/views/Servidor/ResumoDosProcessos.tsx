import type { ReactNode } from 'react';
import { Box, Chip, Stack, Typography } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { Grade } from '../../components/ui/Grade';
import type { ServidorProcessos } from '../../types/servidor';
import { Barra } from './PartesDoAgora';
import { bytes, duracao, numero, pct, tomCarga, tomUso } from './formatos';
import { percentualDe, textoDoSwap } from './processos';

function Medidor({ rotulo, valor, texto }: Readonly<{ rotulo: string; valor: number; texto: ReactNode }>) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '3.5rem 1fr auto', alignItems: 'center', gap: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
        {rotulo}
      </Typography>
      <Barra valor={valor} tom={tomUso(valor)} />
      <Typography
        variant="caption"
        sx={{ fontFamily: 'monospace', textAlign: 'right', minWidth: '4.5rem', fontVariantNumeric: 'tabular-nums' }}
      >
        {texto}
      </Typography>
    </Box>
  );
}

export function ResumoDosProcessos({ dados }: Readonly<{ dados: ServidorProcessos }>) {
  const memPct = percentualDe(dados.memoriaUsada, dados.memoriaTotal);
  const swapPct = percentualDe(dados.swapUsada, dados.swapTotal);
  const nucleos = dados.nucleosPct.length;
  return (
    <Grade colunas={{ xs: 1, md: 2 }} sx={{ gap: 2 }}>
      <SectionCard title="CPU" subtitle={`${pct(dados.cpuPct)} no total · ${nucleos} núcleos`}>
        <Grade colunas={{ xs: 1, sm: 2 }} sx={{ columnGap: 2, rowGap: 0.75 }}>
          {dados.nucleosPct.map((v, i) => (
            <Medidor key={i} rotulo={`CPU ${i}`} valor={v} texto={pct(v)} />
          ))}
        </Grade>
      </SectionCard>
      <SectionCard title="Memória e carga">
        <Stack spacing={1}>
          <Medidor rotulo="Mem" valor={memPct} texto={`${bytes(dados.memoriaUsada)} / ${bytes(dados.memoriaTotal)}`} />
          <Medidor rotulo="Swap" valor={swapPct} texto={textoDoSwap(dados.swapUsada, dados.swapTotal)} />
          <Typography variant="caption" color="text.secondary">
            Buffers e cache: {bytes(dados.memoriaCache)}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 0.5 }}>
            <Chip
              size="small"
              color={tomCarga(dados.carga[0], nucleos) === 'error' ? 'error' : 'default'}
              label={`Carga ${dados.carga.map((c) => numero(c)).join(' · ')}`}
            />
            <Chip size="small" label={`${dados.tarefas} processos · ${dados.threads} threads`} />
            <Chip size="small" label={`${dados.rodando} rodando`} />
            <Chip size="small" label={`Ligado há ${duracao(dados.uptimeSegundos)}`} />
          </Stack>
        </Stack>
      </SectionCard>
    </Grade>
  );
}
