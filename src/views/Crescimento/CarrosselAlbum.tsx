import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Typography, Stack } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { cor, fonte } from './estilo';
import {
  indiceMaisPertoDoCentro,
  marcadorDasPaginas,
  paginaSeguinteEmCiclo,
  paginasComFoto,
  rolagemParaCentralizar,
} from './carrosselAlbum';
import { PontosDasPaginas, Seta } from './ControlesDoCarrossel';
import { fotoAnterior, proximaFoto } from './navegacaoDasFotos';
import { Polaroid } from './Polaroid';
import type { Album, Lugar } from '../../types/crescimento';

const INTERVALO_MS = 4500;

const posicaoDe = (elemento: HTMLElement) => ({ inicio: elemento.offsetLeft, largura: elemento.clientWidth });

const posicoesDosCartoes = (trilho: HTMLElement) =>
  Array.from(trilho.children)
    .filter((cartao) => cartao instanceof HTMLElement)
    .map(posicaoDe);

/**
 * Carrossel do álbum em polaroids: deslizar com o dedo (scroll-snap), setas no computador, indicadores e troca
 * automática (pausa ao tocar, passar o mouse, com `parado` ou com "reduzir movimento"). Tocar abre as fotos da página.
 */
export function CarrosselAlbum({
  album,
  onAbrir,
  onVerTudo,
  parado = false,
}: Readonly<{ album: Album; onAbrir: (l: Lugar) => void; onVerTudo: () => void; parado?: boolean }>) {
  const paginas = useMemo(() => paginasComFoto(album), [album]);
  const trilho = useRef<HTMLDivElement>(null);
  const [ativa, setAtiva] = useState(0);
  const [pausado, setPausado] = useState(false);

  const irPara = useCallback((indice: number) => {
    const elemento = trilho.current;
    const alvo = elemento?.children[indice];
    if (!elemento || !(alvo instanceof HTMLElement)) return;
    elemento.scrollTo({ left: rolagemParaCentralizar(posicaoDe(elemento), posicaoDe(alvo)), behavior: 'smooth' });
  }, []);

  const aoRolar = () => {
    const elemento = trilho.current;
    if (!elemento) return;
    const centro = elemento.scrollLeft + elemento.clientWidth / 2 + elemento.offsetLeft;
    setAtiva(indiceMaisPertoDoCentro(posicoesDosCartoes(elemento), centro));
  };

  useEffect(() => {
    if (pausado || parado || paginas.length < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const temporizador = window.setInterval(() => {
      if (document.hidden) return;
      irPara(paginaSeguinteEmCiclo(ativa, paginas.length));
    }, INTERVALO_MS);
    return () => window.clearInterval(temporizador);
  }, [ativa, pausado, parado, paginas.length, irPara]);

  if (paginas.length === 0) return null;
  const marcador = marcadorDasPaginas(paginas.length);

  return (
    <Box
      component="section"
      aria-roledescription="carrossel"
      aria-label="Álbum"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocusCapture={() => setPausado(true)}
      onBlurCapture={() => setPausado(false)}
      onTouchStart={() => setPausado(true)}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{ justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}
      >
        <Typography
          component="h2"
          sx={{ fontFamily: fonte.titulo, fontWeight: 800, fontSize: '1.75rem', lineHeight: 1.1 }}
        >
          Nosso álbum
        </Typography>
        <Button
          size="small"
          onClick={onVerTudo}
          endIcon={<ChevronRightRoundedIcon />}
          sx={{ fontWeight: 800, color: cor.rosaForte }}
        >
          Ver tudo
        </Button>
      </Stack>

      <Box sx={{ position: 'relative' }}>
        <Seta lado="anterior" desativada={ativa === 0} ir={() => irPara(fotoAnterior(ativa))} />
        <Stack
          ref={trilho}
          onScroll={aoRolar}
          direction="row"
          spacing={2.25}
          sx={{
            overflowX: 'auto',
            scrollSnapType: 'x mandatory', // espaço para a fita, a inclinação e a sombra não serem cortadas pela rolagem
            px: 1.5,
            pt: 2.5,
            pb: 3,
            mx: -1.5,
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {paginas.map(
            (pagina, indice) =>
              pagina.capa && (
                <Polaroid
                  key={pagina.chave}
                  lugar={pagina}
                  capa={pagina.capa}
                  indice={indice}
                  atual={indice === ativa}
                  abrir={() => onAbrir(pagina)}
                />
              ),
          )}
        </Stack>
        <Seta
          lado="proxima"
          desativada={ativa >= paginas.length - 1}
          ir={() => irPara(proximaFoto(ativa, paginas.length))}
        />
      </Box>

      {marcador === 'contador' && (
        <Typography
          variant="caption"
          sx={{ display: 'block', textAlign: 'center', color: cor.tintaSuave, fontWeight: 700 }}
        >
          {ativa + 1} de {paginas.length}
        </Typography>
      )}
      {marcador === 'pontos' && <PontosDasPaginas paginas={paginas} ativa={ativa} irPara={irPara} />}
      <Typography
        sx={{ textAlign: 'center', fontFamily: fonte.mao, fontSize: '1.35rem', color: cor.tintaSuave, mt: 0.5 }}
      >
        Toque numa foto para ver todas
      </Typography>
    </Box>
  );
}
