import { IconButton, Stack } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import type { Passo } from '../../lib/financas/mesVizinho';

interface SetasDeMesProps {
  aoAndar: (passo: Passo) => void;
  semAnterior: boolean;
  semProximo: boolean;
}

export function SetasDeMes({ aoAndar, semAnterior, semProximo }: Readonly<SetasDeMesProps>) {
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <IconButton aria-label="Mês anterior" onClick={() => aoAndar(-1)} disabled={semAnterior}>
        <ChevronLeftRoundedIcon />
      </IconButton>
      <IconButton aria-label="Próximo mês" onClick={() => aoAndar(1)} disabled={semProximo}>
        <ChevronRightRoundedIcon />
      </IconButton>
    </Stack>
  );
}
