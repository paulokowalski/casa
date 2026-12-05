import { useState } from 'react';
import { Box, IconButton, Skeleton, Tooltip, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { SectionCard } from '../../../components/ui/SectionCard';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { SistemaPihole } from '../../../types/pihole';
import { Item, Subtitulo } from '../Host';
import { bytes, dataHora, duracao, graus, pct, tomTemperatura, tomUso } from '../formatos';
import { coluna, grade3, numeroBR, PRIVACIDADE } from './rotulos';

interface SistemaProps {
  sistema: SistemaPihole | null;
  carregando: boolean;
  onMudou: () => void;
}

export function Sistema({ sistema, carregando, onMudou }: Readonly<SistemaProps>) {
  const { notify } = useToast();
  const [apagando, setApagando] = useState<number | null>(null);

  if (!sistema) return carregando ? <Skeleton variant="rounded" height={240} /> : null;
  const u = sistema.uso;
  const temAtualizacao = sistema.versoes.some((v) => v.temAtualizacao);

  const apagar = (id: number) => {
    setApagando(id);
    piholeService
      .apagarMensagem(id)
      .then(() => onMudou())
      .catch((e: Error) => notify(e.message, 'error'))
      .finally(() => setApagando(null));
  };

  return (
    <Box sx={grade3}>
      <SectionCard
        title="Versões"
        subtitle={temAtualizacao ? 'Para atualizar, rode no servidor: sudo pihole -up' : 'Tudo na última versão'}
      >
        <Box sx={coluna}>
          {sistema.versoes.map((v) => (
            <Item
              key={v.componente}
              rotulo={v.componente}
              valor={v.temAtualizacao ? `${v.instalada} → ${v.disponivel}` : (v.instalada ?? '—')}
              tom={v.temAtualizacao ? 'warning' : 'success'}
              dica={v.temAtualizacao ? 'Há uma versão nova' : undefined}
            />
          ))}
          <Subtitulo>Banco de consultas</Subtitulo>
          <Item rotulo="Tamanho" valor={bytes(sistema.banco.tamanhoBytes)} />
          <Item rotulo="Consultas guardadas" valor={numeroBR(sistema.banco.consultas)} />
          <Item rotulo="Desde" valor={dataHora(sistema.banco.desde)} />
          <Item
            rotulo="Privacidade do registro"
            valor={sistema.nivelDePrivacidade === null ? '—' : (PRIVACIDADE[sistema.nivelDePrivacidade] ?? '—')}
          />
        </Box>
      </SectionCard>
      <SectionCard title="Uso" subtitle="Máquina e o processo do Pi-hole (pihole-FTL)">
        <Box sx={coluna}>
          <Item rotulo="Ligado há" valor={duracao(u.ligadoSegundos)} />
          <Item rotulo="CPU" valor={pct(u.cpuPct)} tom={tomUso(u.cpuPct)} />
          <Item rotulo="Memória" valor={pct(u.memoriaPct)} tom={tomUso(u.memoriaPct)} />
          <Item rotulo="Temperatura da CPU" valor={graus(u.temperatura)} tom={tomTemperatura(u.temperatura)} />
          <Item
            rotulo="Carga (1 · 5 · 15 min)"
            valor={u.carga.length ? u.carga.map((c) => c.toLocaleString('pt-BR')).join(' · ') : '—'}
          />
          <Subtitulo>pihole-FTL</Subtitulo>
          <Item rotulo="CPU · memória" valor={`${pct(u.ftlCpuPct)} · ${pct(u.ftlMemoriaPct)}`} />
        </Box>
      </SectionCard>
      <SectionCard title="Avisos do Pi-hole" subtitle="Problemas que o Pi-hole encontrou (carga alta, listas, DNS)">
        {sistema.mensagens.length === 0 ? (
          <Typography variant="caption">Nenhum aviso.</Typography>
        ) : (
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 1 }}>
            {sistema.mensagens.map((m) => (
              <Box
                component="li"
                key={m.id}
                sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', fontSize: '0.8125rem' }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ wordBreak: 'break-word' }}>{m.texto ?? m.tipo}</Box>
                  <Typography variant="caption">
                    {dataHora(m.em)} · {m.tipo}
                  </Typography>
                </Box>
                <Tooltip title="Apagar aviso">
                  <IconButton
                    size="small"
                    aria-label="Apagar aviso"
                    disabled={apagando === m.id}
                    onClick={() => apagar(m.id)}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            ))}
          </Box>
        )}
      </SectionCard>
    </Box>
  );
}
