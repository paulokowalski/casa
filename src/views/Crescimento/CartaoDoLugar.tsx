import { Box, Typography, Stack } from '@mui/material';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import { ateLinhas } from '../../styles/tokens';
import { cor, sombraTinta, visor } from './estilo';
import type { Lugar } from '../../types/crescimento';
import { subtituloDoLugar, tamanhoDoNumero } from './paginaDoAlbum';

const PASTEIS = [cor.rosa, cor.azul, cor.menta, cor.amarelo, cor.lilas];

export function CartaoDoLugar({
  lugar,
  indice,
  onClick,
  forte,
}: Readonly<{ lugar: Lugar; indice: number; onClick?: () => void; forte: string }>) {
  const feito = lugar.situacao === 'FEITO';
  const hoje = lugar.situacao === 'HOJE';
  const futuro = lugar.situacao === 'FUTURO';
  const fundo = PASTEIS[indice % PASTEIS.length];
  const subtitulo = subtituloDoLugar(lugar);
  return (
    <Box
      component={onClick ? 'button' : 'div'}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={`${lugar.titulo}: ${subtitulo}`}
      sx={{
        p: 0,
        border: 0,
        font: 'inherit',
        textAlign: 'left',
        cursor: onClick ? 'pointer' : 'default',
        bgcolor: cor.papel,
        borderRadius: 4,
        overflow: 'hidden',
        boxShadow: feito ? `0 4px 14px ${sombraTinta(0.1)}` : 'none',
        outline: hoje ? `3px solid ${cor.amarelo}` : `1px solid ${cor.borda}`,
        opacity: futuro ? 0.6 : 1,
        transition: 'transform .12s',
        '&:hover': onClick ? { transform: 'translateY(-2px)' } : undefined,
        '&:focus-visible': { outline: `3px solid ${cor.lilas}` },
      }}
    >
      <Box sx={{ position: 'relative', aspectRatio: '4 / 5', bgcolor: feito ? cor.creme : `${fundo}33` }}>
        {feito && lugar.capa ? (
          <Box
            component="img"
            src={lugar.capa.urls.mini}
            alt=""
            loading="lazy"
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: forte,
              fontWeight: 800,
              lineHeight: 1,
            }}
          >
            <Box sx={{ fontSize: tamanhoDoNumero(lugar.numero) }}>{lugar.numero ?? '★'}</Box>
            {lugar.unidade && <Box sx={{ fontSize: '0.8rem', mt: 0.5 }}>{lugar.unidade}</Box>}
          </Box>
        )}
        {feito && (
          <Box
            sx={{
              position: 'absolute',
              left: 8,
              bottom: 8,
              minWidth: 40,
              height: 40,
              px: 0.75,
              borderRadius: 999,
              bgcolor: fundo,
              border: `3px solid ${cor.papel}`,
              color: cor.sobrePastel,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.95rem',
            }}
          >
            {lugar.numero ?? '★'}
          </Box>
        )}
        {feito && lugar.quantidadeFotos > 1 && (
          <Stack
            direction="row"
            spacing={0.25}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              bgcolor: visor.veuForte,
              color: visor.branco,
              borderRadius: 999,
              px: 0.75,
              fontSize: '0.7rem',
              alignItems: 'center',
            }}
          >
            <PhotoLibraryRoundedIcon sx={{ fontSize: 12 }} /> {lugar.quantidadeFotos}
          </Stack>
        )}
      </Box>
      <Box sx={{ p: 1.25 }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: cor.tinta }} noWrap>
          {lugar.titulo}
        </Typography>
        <Typography
          variant="caption"
          sx={{ ...ateLinhas(2), color: hoje ? cor.amareloForte : cor.tintaSuave, fontWeight: hoje ? 700 : 400 }}
          component="p"
        >
          {subtitulo}
        </Typography>
      </Box>
    </Box>
  );
}
