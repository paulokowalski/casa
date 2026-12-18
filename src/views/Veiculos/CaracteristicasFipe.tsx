import { Box, Typography } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import type { ConsultaFipe } from '../../types/veiculos';
import { formatCurrency } from '../../utils/format';

export function CaracteristicasFipe({ fipe }: Readonly<{ fipe: ConsultaFipe }>) {
  const itens: [string, string][] = [
    ['Marca', fipe.marca],
    ['Modelo', fipe.modelo],
    ['Ano-modelo', fipe.ano >= 32000 ? 'Zero km' : String(fipe.ano)],
    ['Combustível', fipe.combustivel],
    ['Código FIPE', fipe.codigoFipe],
    ['Valor FIPE', fipe.valor ? `${formatCurrency(fipe.valor)} (${fipe.mesReferencia})` : '—'],
  ];
  return (
    <Grade
      aria-label="Dados da tabela FIPE"
      colunas={{ xs: 2, sm: 3 }}
      sx={{ gap: 1.5, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}
    >
      {itens.map(([rotulo, valor]) => (
        <Box key={rotulo} sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            {rotulo}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {valor}
          </Typography>
        </Box>
      ))}
    </Grade>
  );
}
