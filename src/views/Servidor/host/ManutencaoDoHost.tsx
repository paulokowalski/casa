import { Box, Typography } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { ServidorHost } from '../../../types/servidor';
import { bytes, dataHora } from '../formatos';
import { coluna } from './apoio';
import { Item, Subtitulo } from './Pecas';
import { metodoDoSsh, tomDoKernel } from './textosDoSistema';

const TIPO_DOCKER: Record<string, string> = {
  Images: 'Imagens',
  Containers: 'Containers',
  'Local Volumes': 'Volumes',
  'Build Cache': 'Cache de build',
};

export function Docker({ h }: Readonly<{ h: ServidorHost }>) {
  const reiniciaram = (h.docker?.containers ?? []).filter((c) => c.reinicios > 0 || c.oomKilled);
  const espaco = h.docker?.espaco ?? [];
  const recuperavel = espaco.reduce((a, e) => a + e.recuperavel, 0);
  return (
    <SectionCard
      title="Docker"
      subtitle={`Espaço usado · ${bytes(recuperavel)} podem ser liberados (docker system prune)`}
    >
      <Box sx={coluna}>
        {espaco.map((e) => (
          <Item
            key={e.tipo}
            rotulo={`${TIPO_DOCKER[e.tipo] ?? e.tipo} (${e.ativos}/${e.total} em uso)`}
            valor={`${bytes(e.tamanho)}${e.recuperavel > 0 ? ` · ${bytes(e.recuperavel)} livráveis` : ''}`}
          />
        ))}
        <Subtitulo>Reinícios sozinhos</Subtitulo>
        {reiniciaram.length === 0 ? (
          <Item rotulo="Nenhum container reiniciou sozinho" valor="ok" tom="success" />
        ) : (
          reiniciaram.map((c) => (
            <Item
              key={c.nome}
              rotulo={c.nome}
              valor={`${c.reinicios} reinício(s)${c.oomKilled ? ' · sem memória (OOM)' : ''}`}
              tom={c.oomKilled ? 'error' : 'warning'}
              dica={`Iniciado ${dataHora(c.iniciadoEm)}`}
            />
          ))
        )}
      </Box>
    </SectionCard>
  );
}

export function Kernel({ h }: Readonly<{ h: ServidorHost }>) {
  return (
    <SectionCard title="Kernel" subtitle="Erros de disco, USB e falta de memória nas últimas 24 h">
      <Box sx={coluna}>
        <Item rotulo="Ocorrências" valor={h.kernel.eventos24h} tom={tomDoKernel(h.kernel.eventos24h)} />
        {h.kernel.ultimos.map((l) => (
          <Typography key={l} variant="caption" component="p" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {l}
          </Typography>
        ))}
      </Box>
    </SectionCard>
  );
}

export function Ssh({ h }: Readonly<{ h: ServidorHost }>) {
  return (
    <SectionCard title="Logins SSH" subtitle="Últimos 7 dias (também avisados no Telegram)">
      {h.loginsSsh.length === 0 ? (
        <EmptyState message="Nenhum login nos últimos 7 dias." compact />
      ) : (
        <Box sx={coluna}>
          {h.loginsSsh.map((l) => (
            <Item
              key={`${l.quando}-${l.origem}`}
              rotulo={`${dataHora(l.quando)} · ${l.usuario}`}
              valor={`${l.origem} · ${metodoDoSsh(l.metodo)}`}
              tom={l.metodo === 'publickey' ? 'neutral' : 'warning'}
            />
          ))}
        </Box>
      )}
    </SectionCard>
  );
}
