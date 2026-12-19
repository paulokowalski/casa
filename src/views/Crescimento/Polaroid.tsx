import { Box, Typography, Stack } from '@mui/material';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import { shadow } from '../../styles/tokens';
import { cor, fonte, visor } from './estilo';
import { srcSetFoto } from './imagens';
import { legendaDaPagina, tituloDaPagina } from './carrosselAlbum';
import type { Foto, Lugar, TipoLugar } from '../../types/crescimento';

const TIPO: Record<TipoLugar, { rotulo: string; fundo: string }> = {
  MESVERSARIO: { rotulo: 'Mêsversário', fundo: cor.amarelo },
  PRIMEIRA_VEZ: { rotulo: 'Primeira vez', fundo: cor.rosa },
  ESPECIAL: { rotulo: 'Especial', fundo: cor.lilas },
};

const CORES_DA_FITA = [cor.amarelo, cor.azul, cor.menta, cor.rosa, cor.lilas];
const INCLINACOES = [-2, 2, -1];
const FOTOS_CARREGADAS_JA = 3;
const CHAVE_DO_NASCIMENTO = 'nascimento';

function FitaAdesiva({ indice }: Readonly<{ indice: number }>) {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        top: -10,
        left: '50%',
        width: 76,
        height: 22,
        transform: 'translateX(-50%) rotate(-3deg)',
        bgcolor: CORES_DA_FITA[indice % CORES_DA_FITA.length],
        opacity: 0.85,
        borderRadius: '3px',
        zIndex: 1,
      }}
    />
  );
}

function EtiquetaDoTipo({ tipo }: Readonly<{ tipo: TipoLugar }>) {
  return (
    <Box
      sx={{
        position: 'absolute',
        top: 8,
        right: 8,
        px: 1.25,
        py: 0.3,
        borderRadius: 99,
        bgcolor: TIPO[tipo].fundo,
        color: cor.sobrePastel,
        fontSize: '0.7rem',
        fontWeight: 800,
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      {TIPO[tipo].rotulo}
    </Box>
  );
}

function QuantidadeDeFotos({ quantidade }: Readonly<{ quantidade: number }>) {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{
        position: 'absolute',
        left: 8,
        bottom: 8,
        alignItems: 'center',
        px: 1,
        py: 0.3,
        borderRadius: 99,
        bgcolor: visor.etiqueta,
        color: cor.tinta,
        fontSize: '0.75rem',
        fontWeight: 800,
      }}
    >
      <PhotoLibraryRoundedIcon sx={{ fontSize: 14, color: cor.rosaForte }} />
      {quantidade} fotos
    </Stack>
  );
}

export function Polaroid({
  lugar,
  capa,
  indice,
  atual,
  abrir,
}: Readonly<{ lugar: Lugar; capa: Foto; indice: number; atual: boolean; abrir: () => void }>) {
  const inclinacao = INCLINACOES[indice % INCLINACOES.length];
  return (
    <Box
      component="button"
      type="button"
      onClick={abrir}
      aria-label={`Ver as fotos de ${lugar.titulo}`}
      aria-current={atual ? 'true' : undefined}
      sx={{
        flex: { xs: '0 0 74%', sm: '0 0 44%', md: '0 0 31%', lg: '0 0 23%', xl: '0 0 18.5%' },
        maxWidth: 380,
        scrollSnapAlign: 'center',
        position: 'relative',
        bgcolor: cor.papel,
        border: 0,
        borderRadius: '6px',
        p: '12px 12px 14px',
        cursor: 'pointer',
        font: 'inherit',
        color: cor.tinta,
        textAlign: 'center',
        boxShadow: shadow.lg,
        transform: atual ? 'rotate(0deg) scale(1.03)' : `rotate(${inclinacao}deg)`,
        transition: 'transform .35s cubic-bezier(.3,1.6,.5,1)',
        '&:hover img': { transform: 'scale(1.05)' },
        '&:focus-visible': { outline: `3px solid ${cor.lilasForte}`, outlineOffset: 3 },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none', '& img': { transition: 'none' } },
      }}
    >
      <FitaAdesiva indice={indice} />
      <Box sx={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: '3px', overflow: 'hidden' }}>
        <Box
          component="img"
          src={capa.urls.media}
          srcSet={srcSetFoto(capa)}
          sizes="(max-width: 420px) 90vw, 380px"
          alt=""
          loading={indice < FOTOS_CARREGADAS_JA ? 'eager' : 'lazy'}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            bgcolor: cor.rosaClaro,
            transition: 'transform .6s cubic-bezier(.2,.8,.2,1)',
          }}
        />
        {lugar.chave !== CHAVE_DO_NASCIMENTO && <EtiquetaDoTipo tipo={lugar.tipo} />}
        {lugar.quantidadeFotos > 1 && <QuantidadeDeFotos quantidade={lugar.quantidadeFotos} />}
      </Box>
      <Typography
        sx={{
          fontFamily: fonte.mao,
          fontWeight: 600,
          fontSize: '1.75rem',
          lineHeight: 1.05,
          mt: 1.25,
          overflowWrap: 'anywhere',
        }}
      >
        {tituloDaPagina(lugar)}
      </Typography>
      <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: cor.tintaSuave }}>
        {legendaDaPagina(lugar)}
      </Typography>
    </Box>
  );
}
