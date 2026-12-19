import type { FiltrosSelecionados } from '../../hooks/useFiltrosCompra';
import { TODOS } from '../../services/financas';
import type { Parcela } from '../../types/financas';
import { agruparPorMes, mesesAPartirDe } from './agruparPorMes';

export interface ConsultaCartao extends FiltrosSelecionados {
  ultimaParcela: string;
}

export const MESES_ANTERIORES = 3;
export const MESES_SEGUINTES = 12;

interface PessoasConhecidas {
  isAdmin: boolean;
  usuario: { id: number; nome: string } | null;
  pessoas: { id: number; nome: string }[];
}

const mesmoNome = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

export function idDaPessoaPeloNome(
  nome: string | undefined,
  { isAdmin, usuario, pessoas }: PessoasConhecidas,
): number | null {
  if (!nome || nome === TODOS) return null;
  if (!isAdmin) return usuario && mesmoNome(usuario.nome, nome) ? usuario.id : null;
  return pessoas.find((p) => mesmoNome(p.nome, nome))?.id ?? null;
}

export function mesmaConsulta(atual: ConsultaCartao | null, nova: ConsultaCartao): boolean {
  if (!atual) return false;
  return (
    atual.ano === nova.ano &&
    atual.mes === nova.mes &&
    atual.pessoa === nova.pessoa &&
    atual.cartao === nova.cartao &&
    atual.ultimaParcela === nova.ultimaParcela
  );
}

export function orcamentoSemCadastro({
  pessoa,
  pessoaId,
  isAdmin,
  pessoasLidas,
}: {
  pessoa: string | undefined;
  pessoaId: number | null;
  isAdmin: boolean;
  pessoasLidas: number;
}): boolean {
  return Boolean(pessoa) && pessoa !== TODOS && pessoaId === null && (!isAdmin || pessoasLidas > 0);
}

export function separarPeriodo(periodo: Parcela[], idx: number) {
  const porMes = agruparPorMes(periodo);
  return {
    doMes: porMes.get(idx) ?? [],
    anteriores: mesesAPartirDe(porMes, idx - MESES_ANTERIORES, MESES_ANTERIORES)
      .reverse()
      .map((m) => m.parcelas),
    proximos: mesesAPartirDe(porMes, idx + 1, MESES_SEGUINTES),
  };
}
