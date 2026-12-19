import { Box, InputAdornment, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import type { Tipo } from './apoio';
import type { FiltroDasCompras } from './comprasDaFatura';

export function FiltrosDasCompras({
  filtro,
  pessoas,
  mudar,
}: Readonly<{ filtro: FiltroDasCompras; pessoas: string[]; mudar: (parte: Partial<FiltroDasCompras>) => void }>) {
  return (
    <Box
      sx={{
        mt: 1.5,
        display: 'grid',
        gap: 1.5,
        gridTemplateColumns: { xs: '1fr', md: pessoas.length > 1 ? '1fr auto 180px' : '1fr auto' },
        alignItems: 'center',
      }}
    >
      <TextField
        size="small"
        placeholder="Buscar produto ou pessoa"
        value={filtro.busca}
        onChange={(e) => mudar({ busca: e.target.value })}
        slotProps={{
          htmlInput: { 'aria-label': 'Buscar compra' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />
      <ToggleButtonGroup
        size="small"
        exclusive
        value={filtro.tipo}
        onChange={(_e, v: Tipo | null) => v && mudar({ tipo: v })}
        aria-label="Tipo de compra"
        sx={{ '& .MuiToggleButton-root': { px: 1.5, textTransform: 'none' } }}
      >
        <ToggleButton value="todas">Todas</ToggleButton>
        <ToggleButton value="parceladas">Parceladas</ToggleButton>
        <ToggleButton value="avista">À vista</ToggleButton>
        <ToggleButton value="estornos">Estornos</ToggleButton>
      </ToggleButtonGroup>
      {pessoas.length > 1 && (
        <TextField
          select
          size="small"
          label="Pessoa"
          value={filtro.pessoa}
          onChange={(e) => mudar({ pessoa: e.target.value })}
        >
          <MenuItem value="">Todas</MenuItem>
          {pessoas.map((p) => (
            <MenuItem key={p} value={p}>
              {p}
            </MenuItem>
          ))}
        </TextField>
      )}
    </Box>
  );
}
