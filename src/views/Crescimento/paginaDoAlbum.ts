import type { Album, Lugar } from '../../types/crescimento';
import { dataCurta, kg, quando } from './formato';

const DIGITOS_DO_NUMERO_GRANDE = 2;

function subtituloDoFeito(lugar: Lugar): string {
  return [dataCurta(lugar.data), lugar.pesoKg != null ? kg(lugar.pesoKg) : null].filter(Boolean).join(' · ');
}

export function subtituloDoLugar(lugar: Lugar): string {
  if (lugar.situacao === 'FEITO') return subtituloDoFeito(lugar);
  if (lugar.situacao === 'FUTURO' && lugar.dias != null) return quando(lugar.dias);
  if (lugar.situacao === 'HOJE') return 'é agora! Toque para guardar';
  if (lugar.dataPrevista) return `${dataCurta(lugar.dataPrevista)} · sem foto`;
  return 'ainda não';
}

export function resumoDoAlbum(album: Album): string {
  const fotos = `${album.totalFotos} ${album.totalFotos === 1 ? 'foto' : 'fotos'}`;
  const mesversarios = `${album.mesversariosComFoto} de ${album.mesversariosPassados} mêsversários com foto`;
  return `${fotos} · ${mesversarios} · ${album.primeirasVezesFeitas} primeiras vezes`;
}

export function separarPrimeirasVezes(lugares: Lugar[]): { feitas: Lugar[]; faltam: Lugar[] } {
  return {
    feitas: lugares.filter((l) => l.situacao === 'FEITO'),
    faltam: lugares.filter((l) => l.situacao !== 'FEITO'),
  };
}

export function tamanhoDoNumero(numero: string | null): string {
  return numero && numero.length > DIGITOS_DO_NUMERO_GRANDE ? '2rem' : '2.75rem';
}
