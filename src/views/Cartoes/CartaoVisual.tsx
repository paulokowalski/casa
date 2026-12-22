import { useId } from 'react';
import { Box, ButtonBase, IconButton, Stack, Typography, alpha } from '@mui/material';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { Dica } from '../../components/ui/Dica';
import { animacao, palette, radius, shadow, tinta } from '../../styles/tokens';
import { StatusPill } from '../../components/ui/StatusPill';
import type { Cartao, FaturaEmAberto } from '../../types/cartoes';
import { formatCurrency, todayISO } from '../../utils/format';
import { corDoCartao, textoDosDias } from './cartoes';
import { situacaoDaFatura, tituloDaFatura } from './faturaEmAberto';

const ALTURA_MINIMA = 232;

function FaturaNoCartao({ fatura }: Readonly<{ fatura: FaturaEmAberto | null }>) {
  if (!fatura) {
    return (
      <Typography variant="body2" color="inherit" sx={{ opacity: 0.9 }}>
        Nenhuma fatura em aberto
      </Typography>
    );
  }
  const hoje = todayISO();
  const situacao = situacaoDaFatura(fatura, hoje);
  return (
    <>
      <Typography variant="body2" color="inherit" sx={{ opacity: 0.9 }}>
        {tituloDaFatura(fatura, hoje)}
      </Typography>
      <Stack direction="row" useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1, rowGap: 0.25 }}>
        <Typography component="span" color="inherit" sx={{ fontWeight: 700, fontSize: '1.5rem', lineHeight: 1.25 }}>
          {formatCurrency(fatura.total)}
        </Typography>
        <StatusPill tone={situacao.tom}>{situacao.texto}</StatusPill>
      </Stack>
    </>
  );
}

export function CartaoVisual({
  cartao: c,
  fatura,
  onAbrir,
  onEditar,
  onExcluir,
}: Readonly<{
  cartao: Cartao;
  fatura: FaturaEmAberto | null | undefined;
  onAbrir: () => void;
  onEditar: () => void;
  onExcluir: () => void;
}>) {
  const idDaFatura = useId();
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
        width: '100%',
        aspectRatio: '1.586',
        minHeight: ALTURA_MINIMA,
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
        aria-describedby={idDaFatura}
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
        <Box id={idDaFatura} sx={{ minWidth: 0 }}>
          {fatura !== undefined && <FaturaNoCartao fatura={fatura} />}
        </Box>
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
              {textoDosDias(c)}
            </Typography>
          </Stack>
        </Box>
      </ButtonBase>
      <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 1, zIndex: 1 }}>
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
