import { IconButton, Stack } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { FilterBar } from '../../../components/ui/FilterBar';
import { ANO_INICIAL_ENERGIA, useEnergia } from '../../../contexts/EnergiaContext';
import { MONTHS_PT, capitalize } from '../../../utils/format';

export function Filtro() {
  const { ano, setAno, mes, setMes } = useEnergia();
  const anoAtual = new Date().getFullYear();
  const anos = Array.from({ length: anoAtual - ANO_INICIAL_ENERGIA + 2 }, (_, i) => String(ANO_INICIAL_ENERGIA + i));
  const indice = Number(ano) * 12 + Number(mes) - 1;
  const ir = (delta: number) => {
    const novo = indice + delta;
    setAno(String(Math.floor(novo / 12)));
    setMes(String((novo % 12) + 1).padStart(2, '0'));
  };
  const primeiro = indice <= ANO_INICIAL_ENERGIA * 12;
  const ultimo = indice >= Number(anos[anos.length - 1]) * 12 + 11;

  return (
    <FilterBar
      fields={[
        {
          id: 'energia-ano',
          label: 'Ano',
          value: ano,
          onChange: setAno,
          options: anos.map((a) => ({ value: a, label: a })),
        },
        {
          id: 'energia-mes',
          label: 'Mês',
          value: mes,
          onChange: setMes,
          options: MONTHS_PT.map((m, i) => ({ value: String(i + 1).padStart(2, '0'), label: capitalize(m) })),
        },
      ]}
    >
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        <IconButton aria-label="Mês anterior" onClick={() => ir(-1)} disabled={primeiro}>
          <ChevronLeftRoundedIcon />
        </IconButton>
        <IconButton aria-label="Próximo mês" onClick={() => ir(1)} disabled={ultimo}>
          <ChevronRightRoundedIcon />
        </IconButton>
      </Stack>
    </FilterBar>
  );
}
