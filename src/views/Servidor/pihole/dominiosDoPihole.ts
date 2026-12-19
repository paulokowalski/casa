import type { DominioPihole, FormaDominio, NovoDominioPihole, TipoDominio } from '../../../types/pihole';

export function dominiosVisiveis(dominios: DominioPihole[], ocultos: ReadonlySet<string>): DominioPihole[] {
  return dominios
    .filter((d) => !ocultos.has(String(d.id)))
    .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.dominio.localeCompare(b.dominio, 'pt-BR'));
}

export function novoDominio(
  dominio: string,
  tipo: TipoDominio,
  forma: FormaDominio,
  comentario: string,
): NovoDominioPihole | null {
  if (!dominio.trim()) return null;
  return { dominio: dominio.trim(), tipo, forma, comentario: comentario.trim() || undefined };
}

export function acaoDoDominio(tipo: TipoDominio): string {
  return tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado';
}

export function rotuloDaAcao(d: DominioPihole): string {
  return `${acaoDoDominio(d.tipo)}${d.forma === 'REGEX' ? ' (regex)' : ''}`;
}

export function tipoDoDominio(valor: string): TipoDominio {
  return valor === 'PERMITIDO' ? 'PERMITIDO' : 'BLOQUEADO';
}

export function formaDoDominio(valor: string): FormaDominio {
  return valor === 'REGEX' ? 'REGEX' : 'EXATO';
}

export interface RegraDoDominio {
  dominio: string;
  tipo: TipoDominio;
}

export interface TextosDaRegra {
  titulo: string;
  descricao: string;
  botao: string;
}

export function textosDaRegra(regra: RegraDoDominio | null): TextosDaRegra {
  if (regra?.tipo === 'PERMITIDO') {
    return {
      titulo: 'Permitir o domínio?',
      descricao: `${regra.dominio} deixa de ser bloqueado em todos os aparelhos da casa.`,
      botao: 'Permitir',
    };
  }
  return {
    titulo: 'Bloquear o domínio?',
    descricao: `${regra?.dominio ?? ''} passa a ser bloqueado em todos os aparelhos da casa. Se algo parar de funcionar, remova em "Bloquear e permitir".`,
    botao: 'Bloquear',
  };
}
