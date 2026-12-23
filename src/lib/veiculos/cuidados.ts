import type { CarroDaApi, Cuidado, QuilometragemRegistrada, TipoDeCuidado, Veiculo } from '../../types/veiculos';
import { formatDateBR, formatNumber } from '../../utils/format';
import { diasAte } from '../avisos/comum';

const DIAS_CONTADOS = 30;
const KM_CONTADOS = 1000;

export const ROTULO_DO_CUIDADO: Record<TipoDeCuidado, string> = {
  IPVA: 'IPVA',
  LICENCIAMENTO: 'Licenciamento',
  SEGURO: 'Seguro',
  REVISAO: 'Revisão',
  OUTRO: 'Outro',
};

export const emKm = (km: number): string => `${formatNumber(km, 0)} km`;

function textoDosDias(dias: number): string | null {
  if (dias === 0) return 'vence hoje';
  if (dias === 1) return 'vence amanhã';
  if (dias === -1) return 'venceu ontem';
  if (dias < 0) return `venceu há ${-dias} dias`;
  return dias <= DIAS_CONTADOS ? `vence em ${dias} dias` : null;
}

interface Prazo {
  texto: string;
  urgencia: 'vencido' | 'perto' | 'longe';
}

function prazoPelaData(data: string, agora: Date): Prazo {
  const dias = diasAte(data, agora);
  const contagem = textoDosDias(dias);
  if (!contagem) return { texto: formatDateBR(data), urgencia: 'longe' };
  const texto = dias === 0 ? contagem : `${contagem} (${formatDateBR(data)})`;
  return { texto, urgencia: dias < 0 ? 'vencido' : 'perto' };
}

function prazoPelaKm(proximaKm: number, previsao: string | null, falta: number | null, agora: Date): Prazo {
  if (falta !== null && falta <= 0) return { texto: `passou dos ${emKm(proximaKm)}`, urgencia: 'vencido' };
  const chegaLogo = previsao !== null && diasAte(previsao, agora) <= DIAS_CONTADOS;
  const perto = falta !== null && (falta <= KM_CONTADOS || chegaLogo);
  const meta = perto
    ? `${falta === 1 ? 'falta' : 'faltam'} ${emKm(falta)} para os ${emKm(proximaKm)}`
    : emKm(proximaKm);
  return {
    texto: previsao ? `${meta} (por volta de ${formatDateBR(previsao)})` : meta,
    urgencia: perto ? 'perto' : 'longe',
  };
}

export function prazoDoCuidado(cuidado: Cuidado, kmAtual: number | null, agora = new Date()): string {
  const { proximaData, proximaKm, previsaoPorKm } = cuidado;
  const prazos = [
    proximaData === null ? null : prazoPelaData(proximaData, agora),
    proximaKm === null
      ? null
      : prazoPelaKm(proximaKm, previsaoPorKm, kmAtual === null ? null : proximaKm - kmAtual, agora),
  ].filter((prazo) => prazo !== null);
  if (prazos.length === 0) return 'sem próxima data';
  const textos = (urgencia: Prazo['urgencia']) => prazos.filter((p) => p.urgencia === urgencia).map((p) => p.texto);
  const vencidos = textos('vencido');
  return vencidos.length > 0 ? vencidos.join(' e ') : [...textos('perto'), ...textos('longe')].join(' ou ');
}

export const comCuidados = (carro: CarroDaApi): Veiculo => ({
  ...carro,
  quilometragem: carro.quilometragem ?? null,
  cuidados: carro.cuidados ?? [],
});

export function detalheDoCuidado(cuidado: Cuidado, kmAtual: number | null, agora = new Date()): string {
  const prazo = prazoDoCuidado(cuidado, kmAtual, agora);
  return cuidado.feitoEm ? `${prazo} · feito em ${formatDateBR(cuidado.feitoEm)}` : prazo;
}

export function textoDaQuilometragem(quilometragem: QuilometragemRegistrada | null): string {
  if (!quilometragem) return 'Quilometragem não informada';
  const { km, data, kmPorMes } = quilometragem;
  return [
    emKm(km),
    data ? `em ${formatDateBR(data)}` : 'data não informada',
    kmPorMes !== null ? `${emKm(kmPorMes)}/mês` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
