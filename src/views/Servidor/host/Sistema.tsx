import { Box, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import type { ServidorHost } from '../../../types/servidor';
import { dataHora, pct, relativo, tomUso } from '../formatos';
import { coluna } from './apoio';
import { Item, Subtitulo } from './Pecas';
import {
  dicaDasImagens,
  nomeUnidade,
  subtituloDosServicos,
  textoDoReinicio,
  tomDaUnidade,
  tomDasImagens,
  tomDosPacotes,
  valorDaTarefa,
  valorDasImagens,
  valorDoServico,
  valorDosPacotes,
} from './textosDoSistema';

export function Servicos({ h }: Readonly<{ h: ServidorHost }>) {
  const instalados = h.servicos.filter((s) => s.instalado);
  const comTimer = instalados.filter((s) => s.timerAtivo !== null);
  const daemons = instalados.filter((s) => s.timerAtivo === null);
  return (
    <SectionCard title="Serviços e tarefas" subtitle={subtituloDosServicos(h.unidadesFalhas)}>
      <Box sx={coluna}>
        <Subtitulo>Tarefas agendadas</Subtitulo>
        {comTimer.map((s) => (
          <Item
            key={s.unidade}
            rotulo={nomeUnidade(s)}
            valor={valorDaTarefa(s)}
            tom={tomDaUnidade(s)}
            dica={`Última: ${dataHora(s.ultimaExecucao)} · próxima: ${dataHora(s.proximaExecucao)}`}
          />
        ))}
        <Subtitulo>Serviços</Subtitulo>
        {daemons.map((s) => (
          <Item key={s.unidade} rotulo={nomeUnidade(s)} valor={valorDoServico(s)} tom={tomDaUnidade(s)} />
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
  return (
    <SectionCard
      title="Atualizações"
      subtitle="Pacotes do sistema (segurança instala sozinho) e imagens Docker com versão nova no registro"
    >
      <Box sx={coluna}>
        <Item
          rotulo="Reinício necessário"
          valor={textoDoReinicio(a)}
          tom={a.reinicioNecessario ? 'warning' : 'success'}
        />
        <Item
          rotulo="Pacotes pendentes"
          valor={valorDosPacotes(a)}
          tom={tomDosPacotes(a)}
          dica={a.pacotes.map((p) => `${p.pacote} ${p.versao}`).join('\n') || undefined}
        />
        {a.pacotes.length > 0 && (
          <Typography variant="caption" component="p" sx={{ wordBreak: 'break-word' }}>
            {a.pacotes.map((p) => p.pacote).join(', ')}
          </Typography>
        )}
        <Item
          rotulo="Imagens Docker desatualizadas"
          valor={valorDasImagens(a)}
          tom={tomDasImagens(a)}
          dica={dicaDasImagens(a)}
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
