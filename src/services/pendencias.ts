import { pendenciasDaCasa, pendenciasDe, periodoDasPendencias, type Pendencia } from '../lib/financas/pendencias';
import { contasService, faturaService } from './contas';

async function lerContasEFaturas(pessoaId: number, hoje: Date) {
  const { de, ate } = periodoDasPendencias(hoje);
  const [lancamentos, faturas] = await Promise.all([
    contasService.lancamentos(pessoaId, de, ate),
    faturaService.listar(pessoaId, de, ate),
  ]);
  return { lancamentos, faturas };
}

export async function carregarPendencias(pessoaId: number, hoje: Date): Promise<Pendencia[]> {
  const { lancamentos, faturas } = await lerContasEFaturas(pessoaId, hoje);
  return pendenciasDe(lancamentos, faturas);
}

export async function carregarPendenciasDaVisao(
  pessoas: { id: number; nome: string }[],
  hoje: Date,
): Promise<Pendencia[]> {
  const [primeira, ...outras] = pessoas;
  if (outras.length === 0) return carregarPendencias(primeira.id, hoje);
  return pendenciasDaCasa(
    await Promise.all(pessoas.map(async ({ id, nome }) => ({ nome, ...(await lerContasEFaturas(id, hoje)) }))),
  );
}

export async function marcarPendencia(p: Pendencia, paga: boolean, dataPagamento?: string): Promise<void> {
  if ('cartaoId' in p.alvo) {
    await faturaService.marcar({ cartaoId: p.alvo.cartaoId, competencia: p.competencia }, paga, dataPagamento);
    return;
  }
  await contasService.atualizarLancamento(p.alvo.lancamentoId, { paga, dataPagamento });
}
