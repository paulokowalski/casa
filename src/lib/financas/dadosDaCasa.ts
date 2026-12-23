import type { Competencia, Fatura } from '../../types/contas';
import { soma } from './apoioDaVisao';
import type { DadosDoMes, Donos, TotalDaPessoa } from './dadosDoMes';

export interface DadosDeUmaPessoa {
  pessoa: { id: number; nome: string };
  dados: DadosDoMes;
}

const listaEmPortugues = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

export const nomesJuntos = (nomes: readonly string[]): string => listaEmPortugues.format(nomes);

export function unirFaturas(faturas: Fatura[]): Fatura[] {
  const unidas = new Map<string, Fatura>();
  faturas.forEach((f) => {
    const chave = `${f.cartaoId}|${f.competencia}`;
    const anterior = unidas.get(chave);
    unidas.set(chave, anterior ? { ...anterior, total: anterior.total + f.total } : f);
  });
  return [...unidas.values()];
}

function donosDe(porPessoa: DadosDeUmaPessoa[]): Donos {
  const donos = new Map<string, string[]>();
  porPessoa.forEach(({ pessoa, dados }) => {
    const ids = new Set([
      ...dados.contas.map((c) => c.id),
      ...dados.lancamentos.map((l) => l.contaId),
      ...dados.faturas.map((f) => f.cartaoId),
    ]);
    ids.forEach((id) => donos.set(id, [...(donos.get(id) ?? []), pessoa.nome]));
  });
  return donos;
}

function totalDaPessoa({ pessoa, dados }: DadosDeUmaPessoa, competencia: Competencia): TotalDaPessoa {
  const contas = dados.lancamentos.filter((l) => l.competencia === competencia).map((l) => l.valor);
  const cartao = dados.parcelasCartao.map((p) => Number(p.valorParcela) || 0);
  const gastos = soma([...contas, ...cartao]);
  const renda = dados.renda || null;
  return { id: pessoa.id, nome: pessoa.nome, renda, gastos, sobra: renda === null ? null : renda - gastos };
}

function somarCartaoPorMes(porPessoa: DadosDeUmaPessoa[]): Map<number, number> {
  const total = new Map<number, number>();
  porPessoa.forEach(({ dados }) =>
    dados.cartaoPorMes.forEach((valor, mes) => total.set(mes, (total.get(mes) ?? 0) + valor)),
  );
  return total;
}

export function juntarDados(porPessoa: DadosDeUmaPessoa[], competencia: Competencia): DadosDoMes {
  const semRendaLida = porPessoa.filter(({ dados }) => dados.rendaIndisponivel).map(({ pessoa }) => pessoa.nome);
  if (semRendaLida.length > 0) throw new Error(`Não foi possível carregar a renda de ${nomesJuntos(semRendaLida)}.`);
  return {
    lancamentos: porPessoa.flatMap(({ dados }) => dados.lancamentos),
    contas: porPessoa.flatMap(({ dados }) => dados.contas),
    parcelasCartao: porPessoa.flatMap(({ dados }) => dados.parcelasCartao),
    cartaoPorMes: somarCartaoPorMes(porPessoa),
    renda: soma(porPessoa.map(({ dados }) => dados.renda ?? 0)) || null,
    rendaHerdada: false,
    rendaDoCadastro: false,
    rendaIndisponivel: false,
    faturas: unirFaturas(porPessoa.flatMap(({ dados }) => dados.faturas)),
    donos: donosDe(porPessoa),
    porPessoa: porPessoa
      .map((p) => totalDaPessoa(p, competencia))
      .filter((t) => t.renda !== null || Math.abs(t.gastos) > 0),
  };
}

export const pessoasSemRenda = (porPessoa: readonly TotalDaPessoa[]): string[] =>
  porPessoa.filter((p) => p.renda === null && p.gastos > 0).map((p) => p.nome);
