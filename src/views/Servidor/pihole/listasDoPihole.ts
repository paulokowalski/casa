import type { ListaPihole, NovaListaPihole, TipoLista } from '../../../types/pihole';

export function dominiosNasListasAtivas(listas: ListaPihole[]): number {
  return listas.filter((l) => l.ativa && l.tipo === 'BLOQUEIO').reduce((soma, l) => soma + l.dominios, 0);
}

export function novaLista(endereco: string, tipo: TipoLista, comentario: string): NovaListaPihole | null {
  if (!endereco.trim()) return null;
  return { endereco: endereco.trim(), tipo, comentario: comentario.trim() || undefined };
}

export function descricaoDaLista(lista: ListaPihole): string {
  return `${lista.tipo === 'PERMISSAO' ? 'Permite · ' : ''}${lista.comentario ?? ''}`;
}

export function tipoDaLista(valor: string): TipoLista {
  return valor === 'PERMISSAO' ? 'PERMISSAO' : 'BLOQUEIO';
}
