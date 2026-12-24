import { Box, Stack, Typography } from '@mui/material';
import type { ItemAgenda } from '../../types/agenda';
import { CartaoDoItem } from './CartaoDoItem';
import { resumoParaTras } from './telaDaAgenda';

interface ParaTrasProps {
  itens: readonly ItemAgenda[];
  hoje: string;
  aoAbrir: (item: ItemAgenda) => void;
}

export function ParaTras({ itens, hoje, aoAbrir }: Readonly<ParaTrasProps>) {
  if (itens.length === 0) return null;
  return (
    <Box component="section" aria-label="Ficou para trás" sx={{ mb: 2.5 }}>
      <Typography component="h3" variant="subtitle2" color="text.secondary">
        Ficou para trás
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
        Abra para marcar como feito ou mudar a data.
      </Typography>
      <Stack spacing={0.75}>
        {itens.map((item) => (
          <CartaoDoItem key={item.chave} item={item} resumo={resumoParaTras(item, hoje)} aoAbrir={aoAbrir} />
        ))}
      </Stack>
    </Box>
  );
}
