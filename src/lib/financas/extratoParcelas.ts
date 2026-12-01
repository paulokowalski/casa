import { mesIdx, rotuloMesAno } from './parcelas';

/** Mês corrente em aaaa-mm. */
export const competenciaAtual = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** "aaaa-mm" -> "mar/26". */
export const rotuloCompetencia = (competencia: string) => {
  const [ano, mes] = competencia.split('-').map(Number);
  return rotuloMesAno(mesIdx({ ano, mes }));
};

export const plural = (n: number, singular: string, varios = `${singular}s`) => `${n} ${n === 1 ? singular : varios}`;
