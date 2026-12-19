import { Box, IconButton, Stack } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { shadow } from '../../styles/tokens';
import { cor } from './estilo';
import type { Lugar } from '../../types/crescimento';

type Lado = 'anterior' | 'proxima';

export function Seta({ lado, desativada, ir }: Readonly<{ lado: Lado; desativada: boolean; ir: () => void }>) {
  const ehAnterior = lado === 'anterior';
  return (
    <IconButton
      aria-label={ehAnterior ? 'Página anterior' : 'Próxima página'}
      onClick={ir}
      disabled={desativada}
      sx={{
        display: { xs: 'none', sm: 'inline-flex' },
        position: 'absolute',
        top: '42%',
        [ehAnterior ? 'left' : 'right']: 4,
        transform: 'translateY(-50%)',
        zIndex: 2,
        width: 46,
        height: 46,
        bgcolor: cor.papel,
        color: cor.rosaForte,
        boxShadow: shadow.lg,
        '&:hover': { bgcolor: cor.papel, transform: 'translateY(-50%) scale(1.06)' },
        '&.Mui-disabled': { opacity: 0, pointerEvents: 'none' },
        transition: 'opacity .2s, transform .2s',
      }}
    >
      {ehAnterior ? <ChevronLeftRoundedIcon /> : <ChevronRightRoundedIcon />}
    </IconButton>
  );
}

export function PontosDasPaginas({
  paginas,
  ativa,
  irPara,
}: Readonly<{ paginas: Lugar[]; ativa: number; irPara: (indice: number) => void }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', flexWrap: 'wrap' }}>
      {paginas.map((pagina, indice) => (
        <Box
          key={pagina.chave}
          component="button"
          type="button"
          aria-label={`Ir para ${pagina.titulo}`}
          onClick={() => irPara(indice)}
          sx={{
            p: 0,
            border: 0,
            cursor: 'pointer',
            height: 10,
            width: indice === ativa ? 26 : 10,
            borderRadius: 99,
            bgcolor: indice === ativa ? cor.rosaForte : cor.borda,
            transition: 'width .3s, background-color .3s',
          }}
        />
      ))}
    </Stack>
  );
}
