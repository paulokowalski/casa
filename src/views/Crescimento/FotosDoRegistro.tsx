import { Box } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import { Miniatura } from './componentes';
import { visor } from './estilo';
import { srcSetFoto } from './imagens';
import { fotosParaMostrar } from './diario';
import type { Foto } from '../../types/crescimento';

export function FotosDoRegistro({ fotos, abrir }: Readonly<{ fotos: Foto[]; abrir: (i: number) => void }>) {
  if (fotos.length === 0) return null;
  const { mostrar, resto } = fotosParaMostrar(fotos);
  if (fotos.length === 1)
    return (
      <Box
        component="button"
        type="button"
        onClick={() => abrir(0)}
        aria-label="Ver foto"
        sx={{
          p: 0,
          border: 0,
          mt: 1,
          borderRadius: 3,
          overflow: 'hidden',
          display: 'block',
          cursor: 'zoom-in',
          maxWidth: 360,
          width: '100%',
        }}
      >
        <Box
          component="img"
          src={fotos[0].urls.media}
          srcSet={srcSetFoto(fotos[0])}
          sizes="(max-width: 400px) 100vw, 360px"
          alt=""
          loading="lazy"
          sx={{ width: '100%', display: 'block' }}
        />
      </Box>
    );
  return (
    <Grade colunas={4} sx={{ gap: 0.75, mt: 1, maxWidth: 420 }}>
      {mostrar.map((f, i) => (
        <Box key={f.id} sx={{ position: 'relative' }}>
          <Miniatura foto={f} onClick={() => abrir(i)} />
          {i === mostrar.length - 1 && resto > 0 && (
            <Box
              onClick={() => abrir(i)}
              sx={{
                position: 'absolute',
                inset: 0,
                bgcolor: visor.veuForte,
                color: visor.branco,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                cursor: 'zoom-in',
              }}
            >
              +{resto}
            </Box>
          )}
        </Box>
      ))}
    </Grade>
  );
}
