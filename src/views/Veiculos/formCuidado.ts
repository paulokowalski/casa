import type { Cuidado, CuidadoInput, ProximaVez, TipoDeCuidado } from '../../types/veiculos';
import { emKm } from '../../lib/veiculos/cuidados';
import { kmDigitado } from './fichaDoVeiculo';

const KM_MAXIMO = 2_000_000;

export interface CamposDaProximaVez {
  proximaData: string;
  proximaKm: string;
}

export interface CamposDoCuidado extends CamposDaProximaVez {
  tipo: TipoDeCuidado;
  nome: string;
}

export const venceTambemPorKm = (tipo: TipoDeCuidado): boolean => tipo === 'REVISAO';

export function camposDoCuidado(cuidado: Cuidado | null): CamposDoCuidado {
  return {
    tipo: cuidado?.tipo ?? 'IPVA',
    nome: cuidado?.nome ?? '',
    proximaData: cuidado?.proximaData ?? '',
    proximaKm: cuidado?.proximaKm?.toString() ?? '',
  };
}

export function proximaVezParaApi(tipo: TipoDeCuidado, campos: CamposDaProximaVez): ProximaVez {
  return {
    proximaData: campos.proximaData || null,
    proximaKm: venceTambemPorKm(tipo) ? kmDigitado(campos.proximaKm) : null,
  };
}

export function cuidadoParaApi(campos: CamposDoCuidado): CuidadoInput {
  return { tipo: campos.tipo, nome: campos.nome.trim() || null, ...proximaVezParaApi(campos.tipo, campos) };
}

function erroDoNumeroDeKm(km: number): string | null {
  if (Number.isNaN(km)) return 'Número inteiro';
  return km > KM_MAXIMO ? `Até ${emKm(KM_MAXIMO)}` : null;
}

export function erroDaProximaKm(texto: string, kmAtual: number | null): string | null {
  const km = kmDigitado(texto);
  if (km === null) return null;
  if (km === 0) return 'Número inteiro';
  if (kmAtual !== null && km <= kmAtual) return `Maior que a atual (${emKm(kmAtual)})`;
  return erroDoNumeroDeKm(km);
}

export function erroDaQuilometragem(texto: string, kmAtual: number | null): string | null {
  const km = kmDigitado(texto);
  if (km === null) return null;
  if (kmAtual !== null && km < kmAtual) return `Menor que a última (${emKm(kmAtual)})`;
  return erroDoNumeroDeKm(km);
}

export function dicaDaProximaVez(campos: CamposDoCuidado): string | null {
  const { proximaData, proximaKm } = proximaVezParaApi(campos.tipo, campos);
  if (proximaData !== null || proximaKm !== null) return null;
  return venceTambemPorKm(campos.tipo) ? 'Informe a próxima data ou a próxima quilometragem' : 'Informe a próxima data';
}

export function podeSalvarCuidado(campos: CamposDoCuidado): boolean {
  if (campos.tipo === 'OUTRO' && !cuidadoParaApi(campos).nome) return false;
  if (venceTambemPorKm(campos.tipo) && erroDaProximaKm(campos.proximaKm, null)) return false;
  return dicaDaProximaVez(campos) === null;
}

function umAnoDepois(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const ultimoDiaDoMes = new Date(Date.UTC(ano + 1, mes, 0)).getUTCDate();
  return new Date(Date.UTC(ano + 1, mes - 1, Math.min(dia, ultimoDiaDoMes))).toISOString().slice(0, 10);
}

export function proximaDataSugerida(cuidado: Cuidado, hoje: string): string {
  if (cuidado.proximaData === null || venceTambemPorKm(cuidado.tipo)) return umAnoDepois(hoje);
  const doVencimento = umAnoDepois(cuidado.proximaData);
  return doVencimento > hoje ? doVencimento : umAnoDepois(hoje);
}

export function erroDaProximaData(data: string, hoje: string): string | null {
  return data !== '' && data <= hoje ? 'Precisa ser depois de hoje' : null;
}
