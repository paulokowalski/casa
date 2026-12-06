import { Box, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { Tone } from '../../../styles/tokens';
import type { ServidorHost, UnidadeHost } from '../../../types/servidor';
import { bytes, dataHora, pct, relativo, tomUso } from '../formatos';
import { coluna } from './apoio';
import { Item, Subtitulo } from './Pecas';

function nomeUnidade(u: UnidadeHost): string {
  return u.unidade.replace(/\.service$/, '');
}

export function Servicos({ h }: Readonly<{ h: ServidorHost }>) {
  const instalados = h.servicos.filter((s) => s.instalado);
  const comTimer = instalados.filter((s) => s.timerAtivo !== null);
  const daemons = instalados.filter((s) => s.timerAtivo === null);
  const tom = (s: UnidadeHost): Tone =>
    !s.ok || s.timerAtivo === false ? 'error' : s.reinicios > 0 ? 'warning' : 'success';
  return (
    <SectionCard
      title="Serviços e tarefas"
      subtitle={
        h.unidadesFalhas.length > 0
          ? `Unidades com falha no systemd: ${h.unidadesFalhas.join(', ')}`
          : 'Nenhuma unidade com falha no systemd'
      }
    >
      <Box sx={coluna}>
        <Subtitulo>Tarefas agendadas</Subtitulo>
        {comTimer.map((s) => (
          <Item
            key={s.unidade}
            rotulo={nomeUnidade(s)}
            valor={
              s.timerAtivo === false
                ? 'timer parado'
                : !s.ok
                  ? `falhou (${s.resultado})`
                  : `${relativo(s.ultimaExecucao)} · próx. ${relativo(s.proximaExecucao)}`
            }
            tom={tom(s)}
            dica={`Última: ${dataHora(s.ultimaExecucao)} · próxima: ${dataHora(s.proximaExecucao)}`}
          />
        ))}
        <Subtitulo>Serviços</Subtitulo>
        {daemons.map((s) => (
          <Item
            key={s.unidade}
            rotulo={nomeUnidade(s)}
            valor={s.ok ? (s.reinicios > 0 ? `rodando · ${s.reinicios} reinício(s)` : 'rodando') : s.estado}
            tom={tom(s)}
          />
        ))}
      </Box>
    </SectionCard>
  );
}

export function Montagens({ h }: Readonly<{ h: ServidorHost }>) {
  const inodes = new Map((h.inodes ?? []).map((i) => [i.ponto, i]));
  return (
    <SectionCard
      title="Discos montados"
      subtitle={`Remontagem automática a cada 2 min · última ação ${relativo(h.montagens.ultimaRemontagemAutomatica)}`}
    >
      <Box sx={coluna}>
        {h.montagens.discos.map((d) => {
          const i = inodes.get(d.ponto);
          return (
            <Stack key={d.ponto} spacing={0.5}>
              <Item
                rotulo={`${d.ponto}${d.dispositivo ? ` · ${d.dispositivo.replace('/dev/', '')}` : ''}`}
                valor={!d.montado ? 'desmontado' : d.somenteLeitura ? 'só leitura' : `inodes ${pct(i?.pct, 0)}`}
                tom={!d.montado || d.somenteLeitura ? 'error' : tomUso(i?.pct)}
                dica={
                  i ? `${i.usados.toLocaleString('pt-BR')} de ${i.total.toLocaleString('pt-BR')} inodes` : undefined
                }
              />
            </Stack>
          );
        })}
        {inodes.get('/') && (
          <Item
            rotulo="/ (eMMC, sistema)"
            valor={`inodes ${pct(inodes.get('/')?.pct, 0)}`}
            tom={tomUso(inodes.get('/')?.pct)}
          />
        )}
      </Box>
    </SectionCard>
  );
}

export function Atualizacoes({ h }: Readonly<{ h: ServidorHost }>) {
  const a = h.atualizacoes;
  const imagens = a.imagensDesatualizadas ?? [];
  const verificadas = a.imagensVerificadasEm ?? null;
  const erroImagens = a.imagensErro ?? null;
  const ultimaVerificacao = verificadas ? `Última verificação: ${dataHora(verificadas)}` : 'Ainda não verificadas';
  return (
    <SectionCard
      title="Atualizações"
      subtitle="Pacotes do sistema (segurança instala sozinho) e imagens Docker com versão nova no registro"
    >
      <Box sx={coluna}>
        <Item
          rotulo="Reinício necessário"
          valor={a.reinicioNecessario ? `sim${a.reinicioPor.length ? ` (${a.reinicioPor.join(', ')})` : ''}` : 'não'}
          tom={a.reinicioNecessario ? 'warning' : 'success'}
        />
        <Item
          rotulo="Pacotes pendentes"
          valor={
            a.pacotesSeguranca > 0 ? `${a.pacotesPendentes} (${a.pacotesSeguranca} de segurança)` : a.pacotesPendentes
          }
          tom={a.pacotesSeguranca > 0 ? 'error' : a.pacotesPendentes > 0 ? 'info' : 'success'}
          dica={a.pacotes.map((p) => `${p.pacote} ${p.versao}`).join('\n') || undefined}
        />
        {a.pacotes.length > 0 && (
          <Typography variant="caption" component="p" sx={{ wordBreak: 'break-word' }}>
            {a.pacotes.map((p) => p.pacote).join(', ')}
          </Typography>
        )}
        <Item
          rotulo="Imagens Docker desatualizadas"
          valor={erroImagens ? 'não verificado' : verificadas ? imagens.length : '—'}
          tom={erroImagens ? 'warning' : imagens.length > 0 ? 'info' : verificadas ? 'success' : 'neutral'}
          dica={erroImagens ? `${erroImagens}. ${ultimaVerificacao}` : ultimaVerificacao}
        />
        {imagens.length > 0 && (
          <Typography variant="caption" component="p" sx={{ wordBreak: 'break-word' }}>
            {imagens.join(', ')}
          </Typography>
        )}
      </Box>
    </SectionCard>
  );
}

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
        <Item
          rotulo="Ocorrências"
          valor={h.kernel.eventos24h}
          tom={h.kernel.eventos24h === 0 ? 'success' : h.kernel.eventos24h > 5 ? 'error' : 'warning'}
        />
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
              valor={`${l.origem} · ${l.metodo === 'publickey' ? 'chave' : l.metodo}`}
              tom={l.metodo === 'publickey' ? 'neutral' : 'warning'}
            />
          ))}
        </Box>
      )}
    </SectionCard>
  );
}
