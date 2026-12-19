import type { Exame } from '../../../types/crescimento';
import { dataCurta } from '../formato';
import { LIMITE, tamanho } from './apoio';

export function examesPorAno(exames: Exame[]): [string, Exame[]][] {
  const grupos = exames.reduce((porAno, e) => {
    const ano = e.data.slice(0, 4);
    return porAno.set(ano, [...(porAno.get(ano) ?? []), e]);
  }, new Map<string, Exame[]>());
  return [...grupos.entries()];
}

export function textoDaQuantidade(quantidade: number): string {
  if (quantidade === 0) return 'Nenhum exame guardado';
  return `${quantidade} ${quantidade === 1 ? 'exame' : 'exames'}`;
}

export function grandeDemais(bytes: number): boolean {
  return bytes > LIMITE;
}

export function descricaoDoExame(exame: Exame): string {
  return `${dataCurta(exame.data)} · ${exame.tipo === 'PDF' ? 'PDF' : 'Imagem'} · ${tamanho(exame.bytes)}`;
}

export function textoSemExames(podeEditar: boolean): string {
  return podeEditar
    ? 'Envie hemogramas, ultrassons, teste do pezinho e outros resultados para tê-los sempre à mão nas consultas.'
    : 'Os responsáveis ainda não enviaram exames.';
}
