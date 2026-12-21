import { Box, Typography } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';

export function Numero({ rotulo, valor, detalhe }: Readonly<{ rotulo: string; valor: string; detalhe?: string }>) {
  return (
    <SectionCard>
      <Box role="group" aria-label={`${rotulo}: ${valor}`}>
        <Typography variant="caption">{rotulo}</Typography>
        <Typography variant="h4">{valor}</Typography>
        {detalhe && (
          <Typography variant="body2" color="text.secondary">
            {detalhe}
          </Typography>
        )}
      </Box>
    </SectionCard>
  );
}
