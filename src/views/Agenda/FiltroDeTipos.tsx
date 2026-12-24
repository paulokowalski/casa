import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import type { TipoItemAgenda } from '../../types/agenda';
import { COR_TIPO, ROTULO_TIPO } from './calendario';
import { textoDosOcultos } from './filtroDaAgenda';

const ALTURA_DO_TOQUE = 44;

interface FiltroDeTiposProps {
  tipos: readonly TipoItemAgenda[];
  ocultos: readonly TipoItemAgenda[];
  quantosOcultos: number;
  carregando: boolean;
  aoAlternar: (tipo: TipoItemAgenda) => void;
  aoMostrarTudo: () => void;
}

export function FiltroDeTipos({
  tipos,
  ocultos,
  quantosOcultos,
  carregando,
  aoAlternar,
  aoMostrarTudo,
}: Readonly<FiltroDeTiposProps>) {
  if (tipos.length === 0 && !carregando) return null;
  return (
    <Box sx={{ mb: 1.5 }}>
      <Stack
        direction="row"
        role="group"
        aria-label="Tipos mostrados"
        sx={{
          gap: 1,
          minHeight: ALTURA_DO_TOQUE,
          alignItems: 'center',
          flexWrap: { xs: 'nowrap', sm: 'wrap' },
          overflowX: { xs: 'auto', sm: 'visible' },
        }}
      >
        {tipos.map((tipo) => {
          const mostrado = !ocultos.includes(tipo);
          return (
            <Chip
              key={tipo}
              label={ROTULO_TIPO[tipo]}
              icon={
                <Box
                  component="span"
                  sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COR_TIPO[tipo], flexShrink: 0 }}
                />
              }
              onClick={() => aoAlternar(tipo)}
              variant={mostrado ? 'filled' : 'outlined'}
              aria-pressed={mostrado}
              sx={{
                flexShrink: 0,
                minHeight: { xs: ALTURA_DO_TOQUE, sm: 32 },
                '& .MuiChip-icon': { ml: 1.25, mr: -0.25 },
                ...(!mostrado && { color: 'text.secondary', textDecoration: 'line-through' }),
              }}
            />
          );
        })}
      </Stack>
      {quantosOcultos > 0 && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {textoDosOcultos(quantosOcultos)}
          </Typography>
          <Button size="small" onClick={aoMostrarTudo}>
            Mostrar tudo
          </Button>
        </Stack>
      )}
    </Box>
  );
}
