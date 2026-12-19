import { Chip, InputAdornment, Stack, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { alternarFiltro, type FiltroRapido } from '../../../lib/financas/transacoes';
import { capitalize } from '../../../utils/format';

const FILTROS_RAPIDOS: { filtro: FiltroRapido; rotulo: string }[] = [
  { filtro: 'parceladas', rotulo: 'Parceladas' },
  { filtro: 'ultima', rotulo: 'Última parcela' },
  { filtro: 'canceladas', rotulo: 'Canceladas' },
  { filtro: 'estornos', rotulo: 'Estornos' },
];

interface FiltrosDasTransacoesProps {
  busca: string;
  onBusca: (busca: string) => void;
  rapidos: FiltroRapido[];
  onRapidos: (rapidos: FiltroRapido[]) => void;
  categoria?: string | null;
  onLimparCategoria?: () => void;
}

export function FiltrosDasTransacoes({
  busca,
  onBusca,
  rapidos,
  onRapidos,
  categoria,
  onLimparCategoria,
}: Readonly<FiltrosDasTransacoesProps>) {
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ flexWrap: 'wrap', alignItems: 'center', width: { xs: '100%', md: 'auto' } }}
    >
      <TextField
        size="small"
        placeholder="Buscar transação"
        value={busca}
        onChange={(e) => onBusca(e.target.value)}
        slotProps={{
          htmlInput: { 'aria-label': 'Buscar transação' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ flex: { xs: '1 1 100%', md: '0 0 220px' } }}
      />
      {categoria && <Chip label={capitalize(categoria)} onDelete={onLimparCategoria} color="primary" />}
      {FILTROS_RAPIDOS.map(({ filtro, rotulo }) => {
        const ativo = rapidos.includes(filtro);
        return (
          <Chip
            key={filtro}
            label={rotulo}
            onClick={() => onRapidos(alternarFiltro(rapidos, filtro))}
            color={ativo ? 'primary' : 'default'}
            variant={ativo ? 'filled' : 'outlined'}
            aria-pressed={ativo}
          />
        );
      })}
    </Stack>
  );
}
