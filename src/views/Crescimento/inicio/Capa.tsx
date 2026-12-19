import { Box, Typography } from '@mui/material';
import ChildCareRoundedIcon from '@mui/icons-material/ChildCareRounded';
import { shadow } from '../../../styles/tokens';
import { acento, cor, fonte } from '../estilo';
import { primeiroNome } from '../formato';
import type { Chamada, Crianca } from '../../../types/crescimento';
import { flutua, semMovimento, titulo } from './estilo';

const Nuvem = ({ sx }: { sx: object }) => (
  <Box component="svg" viewBox="0 0 100 50" aria-hidden sx={{ position: 'absolute', opacity: 0.07, ...sx }}>
    <path d="M20 46 a16 16 0 0 1 2 -32 a22 22 0 0 1 40 -4 a18 18 0 0 1 20 36 z" fill="#ffffff" />
  </Box>
);

const Estrela = ({ sx }: { sx: object }) => (
  <Box component="svg" viewBox="0 0 20 20" aria-hidden sx={{ position: 'absolute', ...sx }}>
    <path
      d="M10 0 l2.6 6.4 6.9 .5 -5.3 4.4 1.7 6.7 -5.9 -3.7 -5.9 3.7 1.7 -6.7 -5.3 -4.4 6.9 -.5 z"
      fill={cor.amarelo}
    />
  </Box>
);

export function Capa({
  crianca,
  chamada,
  onChamada,
}: Readonly<{ crianca: Crianca; chamada: Chamada | null; onChamada: (() => void) | null }>) {
  const nome = primeiroNome(crianca.nome);
  const a = acento(crianca.sexo);
  return (
    <Box
      component="header"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '36px',
        background: `linear-gradient(180deg, ${cor.azulClaro}, ${cor.rosaClaro})`,
        p: { xs: '28px 20px 26px', sm: '28px 28px' },
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'auto minmax(0, 1fr)' },
        justifyItems: { xs: 'center', sm: 'start' },
        textAlign: { xs: 'center', sm: 'left' },
        alignItems: 'center',
        gap: 2.5,
      }}
    >
      <Nuvem sx={{ width: 110, top: 14, right: -10 }} />
      <Nuvem sx={{ width: 130, bottom: -14, left: -30 }} />
      <Nuvem sx={{ width: 80, bottom: -8, left: '55%' }} />
      <Estrela sx={{ width: 18, bottom: 28, right: 30 }} />
      <Estrela sx={{ width: 12, top: 16, left: '42%' }} />
      <Estrela sx={{ width: 14, top: 22, left: 22 }} />

      <Box
        sx={{
          position: 'relative',
          width: { xs: 132, lg: 164 },
          height: { xs: 132, lg: 164 },
          borderRadius: '50%',
          border: `6px solid ${cor.papel}`,
          boxShadow: shadow.lg,
          overflow: 'hidden',
          bgcolor: cor.amarelo,
          display: 'grid',
          placeItems: 'center',
          color: a.forte,
        }}
      >
        {crianca.foto ? (
          <Box
            component="img"
            src={crianca.foto.urls.media}
            alt={crianca.nome}
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <ChildCareRoundedIcon sx={{ fontSize: 72 }} />
        )}
      </Box>

      <Box sx={{ position: 'relative', display: 'grid', gap: 0.75, minWidth: 0, justifyItems: 'inherit' }}>
        <Typography
          component="h2"
          sx={{ ...titulo, fontSize: { xs: '2.3rem', sm: '3rem', lg: '3.4rem' }, color: a.forte }}
        >
          Oi, {nome}!
        </Typography>
        <Typography sx={{ fontFamily: fonte.mao, fontSize: '1.6rem', lineHeight: 1, color: cor.tinta }}>
          {crianca.idade} de muito amor
        </Typography>
        {chamada && onChamada && (
          <Box
            component="button"
            type="button"
            onClick={onChamada}
            sx={{
              mt: 0.75,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1.25,
              maxWidth: '100%',
              bgcolor: cor.papel,
              border: 0,
              borderRadius: '20px',
              p: '8px 14px 8px 8px',
              font: 'inherit',
              color: cor.tinta,
              textAlign: 'left',
              cursor: 'pointer',
              boxShadow: shadow.lg,
              transition: 'transform .15s',
              '&:hover': { transform: 'translateY(-2px)' },
              '&:focus-visible': { outline: `3px solid ${cor.lilasForte}`, outlineOffset: 3 },
            }}
          >
            {/* balão com o número do mês */}
            <Box
              sx={{
                position: 'relative',
                flexShrink: 0,
                width: 46,
                height: 50,
                borderRadius: '50% 50% 50% 50% / 55% 55% 45% 45%',
                bgcolor: cor.amarelo,
                color: cor.sobrePastel,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: fonte.titulo,
                fontWeight: 800,
                lineHeight: 1,
                animation: `${flutua} 3.2s ease-in-out infinite`,
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  bottom: -9,
                  left: '50%',
                  width: '2px',
                  height: 9,
                  bgcolor: cor.tintaSuave,
                },
                ...semMovimento,
              }}
            >
              <Box sx={{ fontSize: '1.35rem' }}>{chamada.numero ?? '★'}</Box>
              {chamada.unidade && <Box sx={{ fontSize: '0.55rem' }}>{chamada.unidade}</Box>}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, lineHeight: 1.25 }}>
                {chamada.dias === 0
                  ? `Hoje ${nome} faz ${chamada.titulo}!`
                  : chamada.dias > 0
                    ? `Faltam ${chamada.dias} ${chamada.dias === 1 ? 'dia' : 'dias'} para ${nome} fazer ${chamada.titulo}!`
                    : `${chamada.titulo}: falta a foto`}
              </Typography>
              <Typography variant="body2" sx={{ color: cor.tintaSuave, fontWeight: 600 }}>
                {chamada.dias > 0 ? 'Já separou a roupinha da foto?' : 'Toque para guardar a foto no álbum.'}
              </Typography>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}
