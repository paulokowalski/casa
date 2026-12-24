import { Box, ButtonBase } from '@mui/material';
import type { ItemAgenda } from '../../types/agenda';
import { COR_TIPO, SOBRE_COR } from './calendario';

interface CartaoDoItemProps {
  item: ItemAgenda;
  resumo: string;
  aoAbrir: (item: ItemAgenda) => void;
}

export function CartaoDoItem({ item, resumo, aoAbrir }: Readonly<CartaoDoItemProps>) {
  return (
    <ButtonBase
      onClick={() => aoAbrir(item)}
      sx={{
        display: 'block',
        textAlign: 'left',
        width: '100%',
        px: 1.5,
        py: 1,
        borderRadius: 2,
        bgcolor: COR_TIPO[item.tipo],
        color: SOBRE_COR,
        opacity: item.concluido ? 0.55 : 1,
      }}
    >
      <Box
        component="span"
        sx={{ display: 'block', fontWeight: 700, textDecoration: item.concluido ? 'line-through' : 'none' }}
      >
        {item.titulo}
      </Box>
      <Box component="span" sx={{ display: 'block', fontSize: '0.8125rem' }}>
        {resumo}
      </Box>
    </ButtonBase>
  );
}
