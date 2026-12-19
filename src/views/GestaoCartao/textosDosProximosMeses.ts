import { rotuloMesAno, rotuloMesLongo } from '../../lib/financas/parcelas';
import type { ProximosMeses } from '../../lib/financas/proximosMeses';
import { palette, tones } from '../../styles/tokens';
import { formatCurrency, formatPercent } from '../../utils/format';

export const COR_LIVRE = { fill: tones.success.bg, stroke: tones.success.border };
export const COR_PARCELAS = palette.brand[600];

export function subtituloDosProximos(d: ProximosMeses | null): string {
  const primeiro = d?.pontos[0];
  const ultimo = d?.pontos.at(-1);
  if (!primeiro || !ultimo) return 'Parcelas já assumidas nos próximos meses';
  const periodo = `${rotuloMesLongo(primeiro.idx).toLowerCase()} a ${rotuloMesLongo(ultimo.idx).toLowerCase()}`;
  const sobra = d?.orcamento ? ' e quanto sobra do orçamento para compras novas' : '';
  return `Parcelas já assumidas de ${periodo}${sobra}`;
}

export const rodapeDasCompras = (quantidade: number) =>
  `parcelas de ${quantidade} compra${quantidade === 1 ? '' : 's'}`;

export const rodapeDaMedia = (d: ProximosMeses) =>
  d.orcamento ? `${formatPercent(d.media / d.orcamento)} do orçamento` : 'nos 12 meses';

export const valorDoMaisPesado = (d: ProximosMeses) => (d.maisPesado ? rotuloMesAno(d.maisPesado.idx) : '—');

export const rodapeDoMaisPesado = (d: ProximosMeses) =>
  d.maisPesado ? `${formatCurrency(d.maisPesado.total)} em parcelas` : '';

export const escalaDasBarras = (d: ProximosMeses) => Math.max(d.orcamento ?? 0, ...d.pontos.map((p) => p.total));
