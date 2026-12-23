import { nomesJuntos, pessoasSemRenda } from '../../lib/financas/dadosDaCasa';
import type { TotalDaPessoa } from '../../lib/financas/dadosDoMes';
import type { Grupo } from '../../lib/financas/visaoMensal';
import { formatCurrency } from '../../utils/format';

export function barraDosGrupos<G extends Pick<Grupo, 'valor'>>(grupos: readonly G[]): (G & { largura: number })[] {
  const comGasto = grupos.filter((g) => g.valor > 0);
  const total = comGasto.reduce((t, g) => t + g.valor, 0);
  return comGasto.map((g) => ({ ...g, largura: (g.valor / total) * 100 }));
}

export const larguraDaFaixa = (pct: number): string => `${Math.min(100, Math.max(0, pct * 100))}%`;

export const textoSemClassificacao = (valor: number): string | null =>
  valor > 0
    ? `${formatCurrency(valor)} em categorias sem classificação: contas entram como essenciais e cartão como estilo de vida.`
    : null;

export function avisoSemRenda(porPessoa: readonly TotalDaPessoa[]): string | null {
  const nomes = pessoasSemRenda(porPessoa);
  const alguemTemRenda = porPessoa.some((p) => p.renda !== null);
  if (nomes.length === 0 || !alguemTemRenda) return null;
  return `Sem renda informada: ${nomesJuntos(nomes)}. A sobra da casa pode estar menor que a real.`;
}
