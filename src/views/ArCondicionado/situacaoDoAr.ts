import type { ArAparelho } from '../../types/arCondicionado';
import { formatCurrency } from '../../utils/format';
import { minutosLegivel } from '../Servidor/formatos';
import { custoEmReais } from './apoio';

const MS_POR_MINUTO = 60_000;

const minutosEntre = (de: string, ate: string) => Math.floor((Date.parse(ate) - Date.parse(de)) / MS_POR_MINUTO);

export function textoDaSituacao(a: ArAparelho): string {
  if (a.minutosSemConexao > 0) return `Sem conexão há ${minutosLegivel(a.minutosSemConexao)}`;
  const estado = a.ligado ? 'Ligado' : 'Desligado';
  const minutos = minutosEntre(a.desde, a.recebidoEm);
  if (minutos < 1) return `${estado} há menos de 1min`;
  return `${estado} há ${a.desdeAntes ? 'mais de ' : ''}${minutosLegivel(minutos)}`;
}

export function textoDeHoje(a: ArAparelho, tarifa: number): string {
  const ligado = `Hoje: ${minutosLegivel(a.minutosLigadoHoje)} ligado`;
  if (a.kwhHoje === null) return ligado;
  const custo = formatCurrency(custoEmReais(a.kwhHoje, tarifa) ?? 0);
  return `${ligado} · ${a.kwhHoje.toLocaleString('pt-BR')} kWh · ${custo}`;
}
