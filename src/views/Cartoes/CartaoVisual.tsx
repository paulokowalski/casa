import { Box, ButtonBase, IconButton, Stack, Typography, alpha } from '@mui/material';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { Dica } from '../../components/ui/Dica';
import { animacao, palette, radius, shadow, tinta } from '../../styles/tokens';
import type { Cartao } from '../../types/cartoes';
import { corDoCartao, textoDoVencimento } from './cartoes';

export function CartaoVisual({
  cartao: c,
  onAbrir,
  onEditar,
  onExcluir,
}: Readonly<{ cartao: Cartao; onAbrir: () => void; onEditar: () => void; onExcluir: () => void }>) {
  const cor = corDoCartao(c.nome);
  const usado = c.compras > 0;
  const botao = {
    color: alpha(palette.white, 0.85),
    '&:hover': { color: palette.white, bgcolor: alpha(palette.white, 0.16) },
  };
  return (
    <Box
      role="listitem"
      sx={{
        position: 'relative',
        aspectRatio: '1.586',
        minHeight: 150,
        borderRadius: `${radius.lg}px`,
        overflow: 'hidden',
        color: palette.white,
        background: `linear-gradient(135deg, ${cor} 0%, color-mix(in srgb, ${cor} 45%, #000) 100%)`,
        boxShadow: shadow.sm,
        transition: animacao.levanta,
        '&:hover': { transform: 'translateY(-3px)', boxShadow: shadow.lg },
        '&::after': {
          content: '""',
          position: 'absolute',
          width: '70%',
          aspectRatio: '1',
          borderRadius: '50%',
          right: '-25%',
          top: '-45%',
          bgcolor: alpha(palette.white, 0.08),
          pointerEvents: 'none',
        },
      }}
    >
      <ButtonBase
        onClick={onAbrir}
        aria-label={`Ver faturas de ${c.nome}`}
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          textAlign: 'left',
          p: 2.25,
          '&:focus-visible': {
            outline: `3px solid ${palette.white}`,
            outlineOffset: -3,
            borderRadius: `${radius.lg}px`,
          },
        }}
      >
        <CreditCardOutlinedIcon sx={{ fontSize: 30, opacity: 0.9 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            title={c.nome}
            sx={{
              fontWeight: 700,
              fontSize: '1.2rem',
              letterSpacing: '0.04em',
              textShadow: `0 1px 2px ${alpha(tinta, 0.25)}`,
            }}
          >
            {c.nome}
          </Typography>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.5, opacity: 0.9 }}>
            <EventOutlinedIcon sx={{ fontSize: 16 }} />
            <Typography variant="body2" color="inherit">
              {textoDoVencimento(c.diaVencimento)}
            </Typography>
          </Stack>
        </Box>
      </ButtonBase>
      <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', zIndex: 1 }}>
        <Dica title="Editar">
          <IconButton size="small" aria-label={`Editar ${c.nome}`} onClick={onEditar} sx={botao}>
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        </Dica>
        <Dica title={usado ? 'Cartão com compras não pode ser excluído' : 'Excluir'}>
          <span>
            <IconButton
              size="small"
              aria-label={`Excluir ${c.nome}`}
              onClick={onExcluir}
              disabled={usado}
              sx={{ ...botao, '&.Mui-disabled': { color: alpha(palette.white, 0.35) } }}
            >
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </span>
        </Dica>
      </Box>
    </Box>
  );
}
