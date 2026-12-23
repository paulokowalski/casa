import type { ArAparelho } from '../../types/arCondicionado';
import { minutosLegivel } from '../Servidor/formatos';

type Desligamento = Pick<ArAparelho, 'modo' | 'ligado' | 'desatualizado' | 'recebidoEm' | 'desligaEm'>;

const MS_POR_MINUTO = 60_000;
const SEM_LIMITE = 0;

export const HORAS_PARA_DESLIGAR = [1, 2, 4, 8];
export const OPCOES_DE_LIMITE = [SEM_LIMITE, 4, 6, 8, 10, 12, 16, 20].map((horas) => ({
  valor: horas,
  rotulo: horas === SEM_LIMITE ? 'Não avisar' : `${horas} h`,
}));

export function textoDoDesligamento({ desligaEm, recebidoEm, desatualizado }: Desligamento): string | null {
  if (desligaEm === null) return null;
  const hora = `Desliga às ${desligaEm.slice(11, 16)}`;
  if (desatualizado) return hora;
  const minutos = Math.ceil((Date.parse(desligaEm) - Date.parse(recebidoEm)) / MS_POR_MINUTO);
  return minutos > 0 ? `${hora} (em ${minutosLegivel(minutos)})` : 'Desligando...';
}

export function mostraDesligamento({ modo, ligado, desligaEm }: Desligamento): boolean {
  return ligado || (desligaEm !== null && modo !== 'off');
}

export const limiteDaSelecao = (horas: number | null) => horas ?? SEM_LIMITE;

export const horasDoLimite = (valor: string): number | null => Number(valor) || null;
