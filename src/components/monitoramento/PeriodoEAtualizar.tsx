import { IconButton, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Dica } from '../ui/Dica';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { Periodo } from './usePainelDoRobo';

interface PeriodoEAtualizarProps {
  periodo: Periodo;
  onPeriodo: (p: Periodo) => void;
  onAtualizar: () => void;
}

/** Ações do cabeçalho de um painel de robô: período do gráfico e "atualizar agora". */
export function PeriodoEAtualizar({ periodo, onPeriodo, onAtualizar }: Readonly<PeriodoEAtualizarProps>) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={periodo}
        onChange={(_, v: Periodo | null) => v && onPeriodo(v)}
        aria-label="Período do gráfico"
      >
        <ToggleButton value="7">7 dias</ToggleButton>
        <ToggleButton value="30">30 dias</ToggleButton>
        <ToggleButton value="90">90 dias</ToggleButton>
        <ToggleButton value="0">Tudo</ToggleButton>
      </ToggleButtonGroup>
      <Dica title="Atualizar agora">
        <IconButton onClick={onAtualizar} aria-label="Atualizar agora">
          <RefreshIcon />
        </IconButton>
      </Dica>
    </Stack>
  );
}
