import { FilterBar } from '../../../components/ui/FilterBar';
import { SetasDeMes } from '../../../components/ui/SetasDeMes';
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
      <SetasDeMes aoAndar={ir} semAnterior={primeiro} semProximo={ultimo} />
    </FilterBar>
  );
}
