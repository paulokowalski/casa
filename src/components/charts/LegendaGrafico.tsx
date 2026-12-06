import { Box, Stack } from '@mui/material';

interface LegendaGraficoProps {
  cor: string;
  texto: string;
  /** Linha tracejada (meta, média, renda) em vez do quadradinho da série. */
  tracejado?: boolean;
  /** Cor do contorno tracejado do quadradinho (série "livre", sem valor próprio). */
  contorno?: string;
}

/** Item da legenda feita à mão acima dos gráficos. */
export function LegendaGrafico({ cor, texto, tracejado, contorno }: Readonly<LegendaGraficoProps>) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}>
      {tracejado ? (
        <Box sx={{ width: 14, borderTop: `2px dashed ${cor}` }} />
      ) : (
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '2px',
            bgcolor: cor,
            border: contorno ? `1px dashed ${contorno}` : undefined,
          }}
        />
      )}
      <span>{texto}</span>
    </Stack>
  );
}
