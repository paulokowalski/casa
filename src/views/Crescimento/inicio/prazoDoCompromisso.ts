import { quando } from '../formato';
import type { Compromisso } from '../../../types/crescimento';

export function prazoDoCompromisso({ tipo, dias, atrasado }: Compromisso): string {
  if (atrasado) return 'atrasada';
  return tipo === 'VACINA' && dias <= 0 ? 'tomar agora' : quando(dias);
}
