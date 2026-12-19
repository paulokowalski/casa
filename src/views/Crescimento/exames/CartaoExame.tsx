import { Box, Stack, Typography } from '@mui/material';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import { cor } from '../estilo';
import type { Exame } from '../../../types/crescimento';
import { descricaoDoExame, textoSemExames } from './listaDeExames';

export function SemExames({ podeEditar }: Readonly<{ podeEditar: boolean }>) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 6,
        px: 2,
        border: `2px dashed ${cor.borda}`,
        borderRadius: 4,
        color: 'text.secondary',
      }}
    >
      <UploadFileRoundedIcon sx={{ fontSize: 48, color: cor.lilasForte, mb: 1 }} />
      <Typography>{textoSemExames(podeEditar)}</Typography>
    </Box>
  );
}

export function CartaoExame({ exame, onAbrir }: Readonly<{ exame: Exame; onAbrir: () => void }>) {
  const pdf = exame.tipo === 'PDF';
  return (
    <Stack
      component="button"
      type="button"
      onClick={onAbrir}
      aria-label={`Ver exame ${exame.titulo}`}
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        p: 1.5,
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        bgcolor: cor.papel,
        border: `1px solid ${cor.borda}`,
        borderRadius: 3,
        minWidth: 0,
        transition: 'border-color .15s, transform .15s',
        '&:hover': { borderColor: cor.lilas, transform: 'translateY(-1px)' },
        '&:focus-visible': { outline: `2px solid ${cor.lilasForte}`, outlineOffset: 2 },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          flexShrink: 0,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: pdf ? cor.rosaClaro : cor.azulClaro,
          color: pdf ? cor.rosaForte : cor.azulForte,
        }}
      >
        {pdf ? <PictureAsPdfOutlinedIcon /> : <ImageOutlinedIcon />}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 700 }} noWrap>
          {exame.titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {descricaoDoExame(exame)}
        </Typography>
        {exame.observacao && (
          <Typography variant="body2" color="text.secondary" noWrap>
            {exame.observacao}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
