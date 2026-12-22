import { useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Badge, Box, Button, IconButton, List, ListItemButton, Popover, Skeleton, Typography } from '@mui/material';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { Dica } from '../ui/Dica';
import { shadow, tones } from '../../styles/tokens';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { alertasDoSino, contagemDoSino, rotuloDoSino } from './sino';
import type { InsightDia } from '../../types/avisos';

const COR_DO_TOM: Record<InsightDia['tom'], string> = {
  ruim: tones.error.solid,
  info: tones.warning.solid,
  bom: tones.success.solid,
  neutro: tones.neutral.solid,
};

/** Sino do topo: conta os avisos que pedem atenção e, ao clicar, lista cada um com o link para a tela dele. */
export function Sino() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const navigate = useNavigate();
  const { avisos, carregando } = useAvisosDoSistema();
  const alertas = useMemo(() => alertasDoSino(avisos), [avisos]);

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
          sx={{ bgcolor: 'background.paper', boxShadow: shadow.xs }}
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
            role: 'dialog',
            'aria-label': 'Alertas',
            sx: { width: 360, maxWidth: 'calc(100vw - 24px)', maxHeight: '70vh', borderRadius: '22px', mt: 1 },
          },
        }}
      >
        <Typography component="h2" sx={{ px: 2, pt: 2, pb: 1, fontWeight: 600, fontSize: '1rem' }}>
          Alertas
        </Typography>
        {carregando && alertas.length === 0 && (
          <Box sx={{ px: 2, pb: 2 }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
          </Box>
        )}
        {!carregando && alertas.length === 0 && (
          <Typography color="text.secondary" sx={{ px: 2, pb: 2 }}>
            Nenhum alerta agora. Tudo em dia!
          </Typography>
        )}
        {alertas.length > 0 && (
          <List disablePadding aria-label="Lista de alertas">
            {alertas.map((a) => (
              <ListItemButton key={a.id} onClick={() => abrir(a)} sx={{ alignItems: 'flex-start', gap: 1.5, py: 1.25 }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 10,
                    height: 10,
                    mt: 0.75,
                    borderRadius: '50%',
                    flexShrink: 0,
                    bgcolor: COR_DO_TOM[a.tom],
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{a.titulo}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {a.texto}
                  </Typography>
                </Box>
              </ListItemButton>
            ))}
          </List>
        )}
        <Box sx={{ px: 1, py: 1, borderTop: 1, borderColor: 'divider', textAlign: 'right' }}>
          <Button component={RouterLink} to="/" onClick={() => setAnchor(null)}>
            Ver o resumo do dia
          </Button>
        </Box>
      </Popover>
    </>
  );
}
