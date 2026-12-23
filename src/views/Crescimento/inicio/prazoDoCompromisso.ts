import { asHoras } from '../../../lib/avisos/comum';
import { quando } from '../formato';
import type { Compromisso } from '../../../types/crescimento';

export function prazoDoCompromisso({ tipo, dias, atrasado, hora }: Compromisso): string {
  if (atrasado) return 'atrasada';
  return tipo === 'VACINA' && dias <= 0 ? 'tomar agora' : `${quando(dias)}${asHoras(hora)}`;
}
