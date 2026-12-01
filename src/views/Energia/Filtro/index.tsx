import { FilterBar } from '../../../components/ui/FilterBar';
import { ANO_INICIAL_ENERGIA, useEnergia } from '../../../contexts/EnergiaContext';
import { MONTHS_PT, capitalize } from '../../../utils/format';

export function Filtro() {
  const { ano, setAno, mes, setMes } = useEnergia();
  const anoAtual = new Date().getFullYear();
  const anos = Array.from({ length: anoAtual - ANO_INICIAL_ENERGIA + 2 }, (_, i) => String(ANO_INICIAL_ENERGIA + i));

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
    />
  );
}
