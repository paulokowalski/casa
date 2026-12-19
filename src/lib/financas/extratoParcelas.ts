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

interface ParcelaDoExtrato {
  competencia: string;
  situacao: string;
  valor: number;
}

export interface TrechoDaVida<Tom> {
  nome: string;
  quantidade: number;
  tom: Tom;
}

export function filtrosComParcelas<F extends { situacoes: string[] }>(
  filtros: F[],
  linhas: Pick<ParcelaDoExtrato, 'situacao'>[],
): F[] {
  return filtros.filter((f) => linhas.some((l) => f.situacoes.includes(l.situacao)));
}

export function linhasPorAno<L extends ParcelaDoExtrato>(linhas: L[], situacoes?: string[]): [string, L[]][] {
  const grupos = linhas
    .filter((l) => !situacoes || situacoes.includes(l.situacao))
    .reduce((porAno, l) => {
      const ano = l.competencia.slice(0, 4);
      return porAno.set(ano, [...(porAno.get(ano) ?? []), l]);
    }, new Map<string, L[]>());
  return [...grupos.entries()];
}

export function totalDasParcelas(linhas: Pick<ParcelaDoExtrato, 'valor'>[]): number {
  return linhas.reduce((soma, l) => soma + l.valor, 0);
}

export function trechosDaVida<Tom>(
  linhas: Pick<ParcelaDoExtrato, 'situacao'>[],
  situacoes: Record<string, { plural: string; tone: Tom }>,
): TrechoDaVida<Tom>[] {
  const tomDoTrecho = new Map<string, Tom>();
  Object.values(situacoes).forEach((s) => {
    if (!tomDoTrecho.has(s.plural)) tomDoTrecho.set(s.plural, s.tone);
  });
  return [...tomDoTrecho.entries()]
    .map(([nome, tom]) => ({
      nome,
      tom,
      quantidade: linhas.filter((l) => situacoes[l.situacao]?.plural === nome).length,
    }))
    .filter((t) => t.quantidade > 0);
}

export function descricaoDaVida(trechos: TrechoDaVida<unknown>[]): string {
  return trechos.map((t) => `${t.quantidade} ${t.nome}`).join(', ');
}
