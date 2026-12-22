import { ReferenceArea } from 'recharts';
import { colors } from '../../styles/colors';

export function FaixasNoMaximo({ faixas }: Readonly<{ faixas: { de: string; ate: string }[] }>) {
  return faixas.map((f) => (
    <ReferenceArea key={f.de} x1={f.de} x2={f.ate} fill={colors.chart.error} fillOpacity={0.12} />
  ));
}
