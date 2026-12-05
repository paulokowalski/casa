import { useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import DevicesOutlinedIcon from '@mui/icons-material/DevicesOutlined';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlined';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import RestartAltOutlinedIcon from '@mui/icons-material/RestartAltOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../contexts/ToastContext';
import { colors } from '../../../styles/colors';
import type { Tone } from '../../../styles/tokens';
import { piholeService } from '../../../services/pihole';
import type { BloqueioPihole, ResultadoAcaoPihole, ResumoPihole } from '../../../types/pihole';
import { Grafico } from '../HistoricoDia';
import { Item } from '../Host';
import { ms, pct, relativo } from '../formatos';
import { coluna, grade3, grade4, numeroBR, rotuloSituacao, tempoRestante } from './rotulos';

const PAUSAS = [
  { rotulo: '5 min', segundos: 5 * 60 },
  { rotulo: '30 min', segundos: 30 * 60 },
  { rotulo: '1 h', segundos: 60 * 60 },
] as const;

function tomBloqueio(b: BloqueioPihole | undefined): Tone {
  if (!b) return 'neutral';
  if (b.estado === 'LIGADO') return 'success';
  if (b.estado === 'DESLIGADO') return 'warning';
  return 'error';
}

function textoBloqueio(b: BloqueioPihole): string {
  if (b.estado === 'LIGADO') return 'ligado';
  if (b.estado === 'DESLIGADO') return b.segundosRestantes ? 'pausado' : 'desligado';
  if (b.estado === 'FALHOU') return 'falhou';
  return 'desconhecido';
}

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
        footer={
          b?.segundosRestantes
            ? `volta a bloquear em ${tempoRestante(b.segundosRestantes)}`
            : r
              ? `${numeroBR(r.listaDeBloqueio.dominios)} domínios nas listas`
              : undefined
        }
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

type Acao = 'listas' | 'dns';

interface ControleProps {
  bloqueio: BloqueioPihole | undefined;
  listasAtualizadasEm: string | null | undefined;
  onBloqueio: (b: BloqueioPihole) => void;
  onListasAtualizadas: () => void;
}

export function Controle({ bloqueio, listasAtualizadasEm, onBloqueio, onListasAtualizadas }: Readonly<ControleProps>) {
  const { notify } = useToast();
  const [mudando, setMudando] = useState(false);
  const [confirmar, setConfirmar] = useState<Acao | null>(null);
  const [executando, setExecutando] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [saida, setSaida] = useState<ResultadoAcaoPihole | null>(null);
  const ligado = bloqueio?.estado === 'LIGADO';

  const alterar = (ligar: boolean, segundos?: number) => {
    setMudando(true);
    piholeService
      .alterarBloqueio(ligar, segundos)
      .then((b) => {
        onBloqueio(b);
        notify(
          ligar
            ? 'Bloqueio ligado'
            : segundos
              ? `Bloqueio pausado por ${tempoRestante(segundos)}`
              : 'Bloqueio desligado até ligar de novo',
          'success',
        );
      })
      .catch((e: Error) => notify(e.message, 'error'))
      .finally(() => setMudando(false));
  };

  const executar = () => {
    if (!confirmar) return;
    setExecutando(true);
    setErroAcao(null);
    const pedido = confirmar === 'listas' ? piholeService.atualizarListas() : piholeService.reiniciarDns();
    pedido
      .then((r) => {
        notify(r.mensagem, 'success');
        if (confirmar === 'listas') {
          setSaida(r);
          onListasAtualizadas();
        }
        setConfirmar(null);
      })
      .catch((e: Error) => setErroAcao(e.message))
      .finally(() => setExecutando(false));
  };

  return (
    <SectionCard title="Controle" subtitle="Pausar libera sites que o bloqueio está quebrando; ele volta sozinho">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {ligado ? (
            <>
              {PAUSAS.map((p) => (
                <Button
                  key={p.segundos}
                  variant="outlined"
                  size="small"
                  startIcon={<PauseCircleOutlineIcon />}
                  disabled={mudando}
                  onClick={() => alterar(false, p.segundos)}
                >
                  Pausar {p.rotulo}
                </Button>
              ))}
              <Button color="warning" size="small" disabled={mudando} onClick={() => alterar(false)}>
                Desligar
              </Button>
            </>
          ) : (
            <Button
              variant="contained"
              size="small"
              startIcon={<PlayCircleOutlineIcon />}
              disabled={mudando || !bloqueio}
              onClick={() => alterar(true)}
            >
              Ligar o bloqueio agora
            </Button>
          )}
          {mudando && <CircularProgress size={18} aria-label="Aplicando" />}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<SyncOutlinedIcon />}
            onClick={() => setConfirmar('listas')}
          >
            Atualizar listas
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RestartAltOutlinedIcon />}
            onClick={() => setConfirmar('dns')}
          >
            Reiniciar DNS
          </Button>
        </Box>
        <Typography variant="caption">
          Listas baixadas {relativo(listasAtualizadasEm)} · o Pi-hole também atualiza sozinho uma vez por semana
        </Typography>
      </Box>

      <ConfirmDialog
        open={confirmar !== null}
        title={confirmar === 'listas' ? 'Atualizar as listas de bloqueio?' : 'Reiniciar o DNS?'}
        description={
          confirmar === 'listas'
            ? 'O Pi-hole baixa de novo todas as listas. Pode levar alguns minutos; o DNS continua funcionando.'
            : 'A internet da casa fica sem DNS por alguns segundos enquanto o Pi-hole reinicia.'
        }
        confirmLabel={confirmar === 'listas' ? 'Atualizar' : 'Reiniciar'}
        loading={executando}
        error={erroAcao}
        onConfirm={executar}
        onClose={() => {
          setConfirmar(null);
          setErroAcao(null);
        }}
      />
      <Modal open={saida !== null} onClose={() => setSaida(null)} title="Listas atualizadas">
        <Box
          component="pre"
          sx={{ m: 0, fontSize: '0.75rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontFamily: 'monospace' }}
        >
          {saida?.saida.length ? saida.saida.join('\n') : 'Sem saída.'}
        </Box>
      </Modal>
    </SectionCard>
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

function ordenado(contagens: Record<string, number>): [string, number][] {
  return Object.entries(contagens).sort((a, b) => b[1] - a[1]);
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
              tom={u.porta === null ? undefined : (u.tempoMs ?? 0) > 300 ? 'warning' : 'success'}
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
