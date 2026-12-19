import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, Dialog, IconButton, Stack, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import { Dica } from '../../components/ui/Dica';
import { cor, visor } from './estilo';
import { fotosParaAdiantar, proporcaoFoto, srcDoVisor } from './imagens';
import { direcaoDoDeslize, fotoAnterior, proximaFoto } from './navegacaoDasFotos';
import type { Foto } from '../../types/crescimento';

function MiniaturasDoVisor({
  fotos,
  atual,
  aoEscolher,
}: Readonly<{ fotos: Foto[]; atual: number; aoEscolher: (indice: number) => void }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', overflowX: 'auto', mt: 1, p: 0.5 }}>
      {fotos.map((f, k) => (
        <Box
          key={f.id}
          component="button"
          type="button"
          aria-label={`Foto ${k + 1}`}
          aria-current={k === atual ? 'true' : undefined}
          onClick={() => aoEscolher(k)}
          sx={{
            flex: '0 0 48px',
            height: 48,
            p: 0,
            borderRadius: 1.5,
            overflow: 'hidden',
            cursor: 'pointer',
            bgcolor: 'transparent',
            border: `3px solid ${k === atual ? cor.amarelo : 'transparent'}`,
            opacity: k === atual ? 1 : 0.55,
            transition: 'opacity .2s',
            '&:hover': { opacity: 1 },
          }}
        >
          <Box
            component="img"
            src={f.urls.mini}
            alt=""
            loading="lazy"
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </Box>
      ))}
    </Stack>
  );
}

export function Visualizador({
  fotos,
  inicio,
  aberto,
  onFechar,
  legenda,
}: Readonly<{ fotos: Foto[]; inicio: number; aberto: boolean; onFechar: () => void; legenda?: ReactNode }>) {
  const [i, setI] = useState(inicio);
  useEffect(() => setI(inicio), [inicio, aberto]);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const foto = fotos[Math.min(i, fotos.length - 1)];
  const [carregada, setCarregada] = useState<string | null>(null);
  useEffect(() => {
    if (!aberto) return;
    for (const url of fotosParaAdiantar(fotos, i)) new Image().src = url;
  }, [aberto, fotos, i]);
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setI(fotoAnterior);
      if (e.key === 'ArrowRight') setI((x) => proximaFoto(x, fotos.length));
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [aberto, fotos.length]);
  if (!foto) return null;
  return (
    <Dialog open={aberto} onClose={onFechar} fullScreen slotProps={{ paper: { sx: { bgcolor: visor.fundo } } }}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ position: 'absolute', top: 'calc(8px + env(safe-area-inset-top))', right: 8, zIndex: 1 }}
      >
        <Dica title="Baixar original">
          <IconButton component="a" href={foto.urls.original} download sx={{ color: visor.branco, bgcolor: visor.veu }}>
            <DownloadRoundedIcon />
          </IconButton>
        </Dica>
        <IconButton onClick={onFechar} aria-label="Fechar" sx={{ color: visor.branco, bgcolor: visor.veu }}>
          <CloseIcon />
        </IconButton>
      </Stack>
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 1,
          minHeight: 0,
          containerType: 'size',
          touchAction: 'pan-y pinch-zoom',
        }}
        onClick={onFechar}
        onTouchStart={(e) => {
          const t = e.touches[0];
          toque.current = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const ini = toque.current;
          const t = e.changedTouches[0];
          toque.current = null;
          if (!ini || !t) return;
          const direcao = direcaoDoDeslize(ini, { x: t.clientX, y: t.clientY });
          if (direcao === 'proxima') setI((x) => proximaFoto(x, fotos.length));
          if (direcao === 'anterior') setI(fotoAnterior);
        }}
      >
        <Box
          component="img"
          src={srcDoVisor(foto, carregada)}
          alt=""
          onClick={(e) => e.stopPropagation()}
          sx={{
            width: `min(100cqw, calc(100cqh * ${proporcaoFoto(foto)}))`,
            height: `min(100cqh, calc(100cqw / ${proporcaoFoto(foto)}))`,
            objectFit: 'contain',
            borderRadius: 1,
          }}
        />
        <Box
          component="img"
          key={foto.urls.media}
          src={foto.urls.media}
          alt=""
          aria-hidden
          onLoad={() => setCarregada(foto.urls.media)}
          sx={{ display: 'none' }}
        />
      </Box>
      {fotos.length > 1 && (
        <>
          <IconButton
            aria-label="Foto anterior"
            disabled={i === 0}
            onClick={() => setI(i - 1)}
            sx={{ position: 'absolute', left: 8, top: '50%', color: visor.branco, bgcolor: visor.veu }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            aria-label="Próxima foto"
            disabled={i === fotos.length - 1}
            onClick={() => setI(i + 1)}
            sx={{ position: 'absolute', right: 8, top: '50%', color: visor.branco, bgcolor: visor.veu }}
          >
            <ChevronRightIcon />
          </IconButton>
        </>
      )}
      <Box sx={{ color: visor.texto, textAlign: 'center', p: 1.5 }}>
        {legenda}
        {fotos.length > 1 && (
          <Typography variant="caption" sx={{ color: visor.textoSuave, display: 'block' }}>
            {i + 1} de {fotos.length}
          </Typography>
        )}
        {fotos.length > 1 && <MiniaturasDoVisor fotos={fotos} atual={i} aoEscolher={setI} />}
      </Box>
    </Dialog>
  );
}
