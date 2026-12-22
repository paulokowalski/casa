import { mesIdx } from './parcelas';

export const soma = (valores: number[]) => valores.reduce((total, valor) => total + valor, 0);

export function ultimoDiaDoMes(competencia: string): string {
  const [ano, mes] = competencia.split('-').map(Number);
  return new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
}

export function idxDeCompetencia(competencia: string): number {
  const [ano, mes] = competencia.split('-').map(Number);
  return mesIdx({ ano, mes });
}
