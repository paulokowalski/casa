import { mesIdx } from './parcelas';

export const soma = (valores: number[]) => valores.reduce((total, valor) => total + valor, 0);

export function idxDeCompetencia(competencia: string): number {
  const [ano, mes] = competencia.split('-').map(Number);
  return mesIdx({ ano, mes });
}

export const diaDe = (iso: string) => Number(iso.slice(8, 10));
