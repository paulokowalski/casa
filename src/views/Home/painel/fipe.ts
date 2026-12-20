import type { Veiculo } from '../../../types/veiculos';
import { MONTHS_SHORT_PT } from '../../../utils/format';
import type { FipeHistorico } from './tipos';

/** Histórico FIPE do primeiro carro: os últimos 13 meses (12 variações) e a projeção para daqui a 12 meses. */
export function montarFipe(veiculos: unknown): FipeHistorico {
  const lista: Veiculo[] = Array.isArray(veiculos) ? veiculos : [];
  const carro = lista.at(0);
  const pontos = (carro?.historico ?? [])
    .map((i) => {
      const ref = String(i.mesReferencia ?? '');
      const m = /^(\d{2})\/(\d{4})$/.exec(ref);
      const rotulo = m ? `${MONTHS_SHORT_PT[Number(m[1]) - 1]}/${m[2].slice(2)}` : ref;
      const ordem = m ? Number(m[2]) * 12 + Number(m[1]) : 0;
      return { referencia: ref, rotulo, valor: Number(i.valor) || 0, ordem };
    })
    .filter((p) => p.valor > 0)
    .sort((a, b) => a.ordem - b.ordem);
  const ultimos = pontos.slice(-13);
  const n = ultimos.length;
  const atual = n ? ultimos[n - 1].valor : null;
  const inicio = n > 1 ? ultimos[0].valor : null;
  const meses = n - 1;
  const variacao12m = atual !== null && inicio ? (atual - inicio) / inicio : null;
  const perdaMensalMedia = atual !== null && inicio && meses > 0 ? (inicio - atual) / meses : null;
  const perdaUltimoMes = n > 1 ? ultimos[n - 2].valor - ultimos[n - 1].valor : null;
  return {
    pontos: ultimos.map(({ referencia, rotulo, valor }) => ({ referencia, rotulo, valor })),
    descricao: carro ? `${carro.apelido} · ${carro.modelo}` : '',
    atual,
    variacao12m,
    perdaMensalMedia,
    perdaUltimoMes,
    projecao12m: atual !== null && perdaMensalMedia !== null ? Math.max(0, atual - perdaMensalMedia * 12) : null,
  };
}
