import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Box,
  Button,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  Popover,
  Skeleton,
  Typography,
} from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { Dica } from '../ui/Dica';
import { shadow, tones } from '../../styles/tokens';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { alertasDoSino, contagemDoSino, outrosAvisosDoSino, rotuloDoSino } from './sino';
import type { Pendencia } from '../../lib/financas/pendencias';
import type { InsightDia } from '../../types/avisos';

const COR_DO_TOM: Record<InsightDia['tom'], string> = {
  ruim: tones.error.solid,
  info: tones.warning.solid,
  bom: tones.success.solid,
  neutro: tones.neutral.solid,
};

interface ItemDoSinoProps {
  aviso: InsightDia;
  abrir: (aviso: InsightDia) => void;
  marcar: (p: Pendencia) => void;
}

function ItemDoSino({ aviso, abrir, marcar }: Readonly<ItemDoSinoProps>) {
  const { pendencia } = aviso;
  return (
    <ListItem disablePadding sx={{ display: 'block' }}>
      <ListItemButton onClick={() => abrir(aviso)} sx={{ alignItems: 'flex-start', gap: 1.5, py: 1.25 }}>
        <Box
          aria-hidden="true"
          sx={{
            width: 10,
            height: 10,
            mt: 0.75,
            borderRadius: '50%',
            flexShrink: 0,
            bgcolor: COR_DO_TOM[aviso.tom],
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{aviso.titulo}</Typography>
          <Typography variant="body2" color="text.secondary">
            {aviso.texto}
          </Typography>
        </Box>
      </ListItemButton>
      {pendencia && (
        <Button
          size="small"
          aria-label={`Marcar ${pendencia.descricao} como paga`}
          onClick={() => marcar(pendencia)}
          sx={{ ml: 4, mb: 0.5, minHeight: 44 }}
        >
          Marcar como paga
        </Button>
      )}
    </ListItem>
  );
}

/** Sino do topo: conta os avisos que pedem atenção e, ao clicar, lista cada um com o link para a tela dele. */
export function Sino() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const { avisos, carregando, marcarComoPaga } = useAvisosDoSistema();
  const painel = useRef<HTMLDivElement>(null);
  const marcar = (p: Pendencia) => {
    painel.current?.focus();
    void marcarComoPaga(p);
  };
  const alertas = useMemo(() => alertasDoSino(avisos), [avisos]);
  const outros = useMemo(() => outrosAvisosDoSino(avisos), [avisos]);
  const semAvisos = alertas.length === 0 && outros.length === 0;

  const rotulo = rotuloDoSino(alertas.length, carregando);
  const abrir = (a: InsightDia) => {
    setAnchor(null);
    if (a.link) navigate(a.link);
  };

  return (
    <>
      <Dica title={rotulo}>
        <IconButton
          aria-label={rotulo}
          aria-haspopup="dialog"
          sx={{ bgcolor: 'background.paper', boxShadow: shadow.xs, '& svg': { pointerEvents: 'none' } }}
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <Badge
            badgeContent={contagemDoSino(alertas.length)}
            color="error"
            sx={{ '& .MuiBadge-badge': { fontWeight: 700 } }}
          >
            {alertas.length > 0 ? <NotificationsActiveOutlinedIcon /> : <NotificationsNoneOutlinedIcon />}
          </Badge>
        </IconButton>
      </Dica>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            ref: painel,
            tabIndex: -1,
            role: 'dialog',
            'aria-label': 'Alertas',
            sx: {
              width: 360,
              maxWidth: 'calc(100vw - 24px)',
              maxHeight: '70vh',
              borderRadius: '22px',
              mt: 1,
              outline: 0,
            },
          },
        }}
      >
        <Typography component="h2" sx={{ px: 2, pt: 2, pb: 1, fontWeight: 600, fontSize: '1rem' }}>
          Alertas
        </Typography>
        {carregando && semAvisos && (
          <Box sx={{ px: 2, pb: 2 }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
          </Box>
        )}
        {!carregando && semAvisos && (
          <Typography color="text.secondary" sx={{ px: 2, pb: 2 }}>
            Nenhum alerta agora. Tudo em dia!
          </Typography>
        )}
        {alertas.length > 0 && (
          <List disablePadding aria-label="Lista de alertas">
            {alertas.map((a) => (
              <ItemDoSino key={a.id} aviso={a} abrir={abrir} marcar={marcar} />
            ))}
          </List>
        )}
        {outros.length > 0 && (
          <>
            <Typography component="h3" variant="body2" color="text.secondary" sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
              Outros avisos
            </Typography>
            <List disablePadding aria-label="Outros avisos">
              {outros.map((a) => (
                <ItemDoSino key={a.id} aviso={a} abrir={abrir} marcar={marcar} />
              ))}
            </List>
          </>
        )}
      </Popover>
    </>
  );
}
