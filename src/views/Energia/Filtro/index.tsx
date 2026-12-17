import { IconButton, Stack } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { FilterBar } from '../../../components/ui/FilterBar';
import { useEnergia } from '../../../contexts/EnergiaContext';
import { MONTHS_PT, capitalize } from '../../../utils/format';
import { anosDoFiltro, limitesDoFiltro, mesVizinho } from '../apoio';

export function Filtro() {
  const { ano, setAno, mes, setMes } = useEnergia();
  const anoAtual = new Date().getFullYear();
  const anos = anosDoFiltro(anoAtual);
  const ir = (delta: number) => {
    const novo = mesVizinho(ano, mes, delta);
    setAno(novo.ano);
    setMes(novo.mes);
  };
  const { primeiro, ultimo } = limitesDoFiltro(ano, mes, anos);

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
