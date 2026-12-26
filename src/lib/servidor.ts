import type { PrevisaoDeDisco, ServidorHost } from '../types/servidor';

const DIAS_PARA_AVISAR_DISCO_CHEIO = 60;
const MAXIMO_ENTRE_VERIFICACOES_MS = 45 * 60_000;

export const discosEnchendo = (previsoes: PrevisaoDeDisco[]): PrevisaoDeDisco[] =>
  previsoes
    .filter((d) => d.diasParaEncher <= DIAS_PARA_AVISAR_DISCO_CHEIO)
    .sort((a, b) => a.diasParaEncher - b.diasParaEncher);

export function textoDoEnchimento({ nome, diasParaEncher }: PrevisaoDeDisco): string {
  if (diasParaEncher === 0) return `${nome} está para encher`;
  return `${nome} enche em cerca de ${diasParaEncher} ${diasParaEncher === 1 ? 'dia' : 'dias'}`;
}

export function verificacaoDosAlertasEmDia({
  desatualizado,
  lidoEm,
  alertas,
}: Pick<ServidorHost, 'desatualizado' | 'lidoEm' | 'alertas'>): boolean {
  if (desatualizado || !alertas.verificadoEm) return false;
  return Date.parse(lidoEm) - Date.parse(alertas.verificadoEm) <= MAXIMO_ENTRE_VERIFICACOES_MS;
}
