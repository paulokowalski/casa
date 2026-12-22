import type { SolarHoje, SolarMes } from './tipos';
import { kw, kwh } from '../formatos';

export function comparacaoComAMedia(hoje: SolarHoje | null, mes: SolarMes | null): number | null {
  if (hoje?.kwh == null || !mes?.mediaDiaria) return null;
  return hoje.kwh / mes.mediaDiaria - 1;
}

export function detalhesDoSolar(hoje: SolarHoje | null): string[] {
  if (!hoje?.pico) return [];
  const pico = `Pico ${kw(hoje.pico.potencia)} às ${hoje.pico.horario}`;
  return hoje.agora ? [pico, `Agora ${kw(hoje.agora.potencia)}`] : [pico];
}

export function textoSemCurva(hoje: SolarHoje | null, falhou: boolean): string {
  if (falhou) return 'Não foi possível carregar a geração de hoje.';
  const semLeitura = 'Nenhuma leitura de potência hoje ainda.';
  return hoje?.kwh != null ? `${semLeitura} Até agora: ${kwh(hoje.kwh)}.` : semLeitura;
}

export function detalheNaLinha(texto: string, indice: number, celular: boolean): string {
  return celular && indice > 0 ? `· ${texto.charAt(0).toLowerCase()}${texto.slice(1)}` : texto;
}
