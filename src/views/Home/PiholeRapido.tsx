import { useEffect, useState } from 'react';
import { Box, Button, Typography, Stack } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import { IconBadge } from '../../components/ui/IconBadge';
import { StatusPill } from '../../components/ui/StatusPill';
import { useToast } from '../../contexts/ToastContext';
import { piholeService } from '../../services/pihole';
import type { BloqueioPihole } from '../../types/pihole';
import { tempoRestante } from '../Servidor/pihole/rotulos';
import { mensagemDoErro } from '../../utils/erros';

const PAUSA_RAPIDA_S = 5 * 60;

/**
 * Atalho do Início para quando um site ou app não abre por causa do bloqueio de anúncios: pausa o Pi-hole por 5 min
 * (ou liga de novo) sem ir até a tela do Servidor. Some quando o Pi-hole não responde.
 */
export function PiholeRapido({ versao }: Readonly<{ versao: number }>) {
  const [bloqueio, setBloqueio] = useState<BloqueioPihole | null>(null);
  const [mudando, setMudando] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    piholeService
      .resumo()
      .then((r) => ativo && setBloqueio(r.bloqueio))
      .catch(() => ativo && setBloqueio(null));
    return () => {
      ativo = false;
    };
  }, [versao]);

  if (!bloqueio || bloqueio.estado === 'DESCONHECIDO') return null;

  const ligado = bloqueio.estado === 'LIGADO';
  const mudar = (ligar: boolean) => {
    setMudando(true);
    piholeService
      .alterarBloqueio(ligar, ligar ? undefined : PAUSA_RAPIDA_S)
      .then((b) => {
        setBloqueio(b);
        notify(ligar ? 'Bloqueio de anúncios ligado.' : 'Bloqueio de anúncios pausado por 5 min.');
      })
      .catch((e: unknown) => notify(mensagemDoErro(e), 'error'))
      .finally(() => setMudando(false));
  };

  const situacao = ligado
    ? 'ligado'
    : bloqueio.segundosRestantes
      ? `pausado · volta em ${tempoRestante(bloqueio.segundosRestantes)}`
      : bloqueio.estado === 'FALHOU'
        ? 'falhou'
        : 'desligado';

  return (
    <Stack
      component="section"
      aria-label="Bloqueio de anúncios"
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        px: 2,
        py: 1.25,
        borderRadius: '22px',
        bgcolor: 'background.paper',
      }}
    >
      <IconBadge tone={ligado ? 'success' : 'warning'} size={28}>
        <ShieldOutlinedIcon />
      </IconBadge>
      <Typography
        variant="body2"
        component={RouterLink}
        to="/servidor?aba=pihole"
        sx={{ color: 'text.primary', fontWeight: 600, textDecoration: 'none' }}
      >
        Bloqueio de anúncios
      </Typography>
      <StatusPill size="sm" tone={ligado ? 'success' : 'warning'}>
        {situacao}
      </StatusPill>
      <Box sx={{ flex: 1 }} />
      {ligado ? (
        <Button size="small" variant="outlined" disabled={mudando} onClick={() => mudar(false)}>
          Pausar 5 min
        </Button>
      ) : (
        <Button size="small" variant="contained" disabled={mudando} onClick={() => mudar(true)}>
          Ligar agora
        </Button>
      )}
    </Stack>
  );
}
