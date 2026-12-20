import { useState } from 'react';
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlined';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlined';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import RestartAltOutlinedIcon from '@mui/icons-material/RestartAltOutlined';
import { SectionCard } from '../../../components/ui/SectionCard';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { BloqueioPihole, ResultadoAcaoPihole } from '../../../types/pihole';
import { relativo } from '../formatos';
import { mensagemDaAlteracao } from './bloqueioDoPihole';
import { mensagemDoErro } from '../../../utils/erros';

const PAUSAS = [
  { rotulo: '5 min', segundos: 5 * 60 },
  { rotulo: '30 min', segundos: 30 * 60 },
  { rotulo: '1 h', segundos: 60 * 60 },
] as const;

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
        notify(mensagemDaAlteracao(ligar, segundos), 'success');
      })
      .catch((e: unknown) => notify(mensagemDoErro(e), 'error'))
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
      .catch((e: unknown) => setErroAcao(mensagemDoErro(e)))
      .finally(() => setExecutando(false));
  };

  return (
    <SectionCard title="Controle" subtitle="Pausar libera sites que o bloqueio está quebrando; ele volta sozinho">
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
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
        </Stack>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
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
        </Stack>
        <Typography variant="caption">
          Listas baixadas {relativo(listasAtualizadasEm)} · o Pi-hole também atualiza sozinho uma vez por semana
        </Typography>
      </Stack>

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
