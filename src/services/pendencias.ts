import { pendenciasDe, periodoDasPendencias, type Pendencia } from '../lib/financas/pendencias';
import { contasService, faturaService } from './contas';

export async function carregarPendencias(pessoaId: number, hoje: Date): Promise<Pendencia[]> {
  const { de, ate } = periodoDasPendencias(hoje);
  const [lancamentos, faturas] = await Promise.all([
    contasService.lancamentos(pessoaId, de, ate),
    faturaService.listar(pessoaId, de, ate),
  ]);
  return pendenciasDe(lancamentos, faturas);
}

export async function marcarPendencia(p: Pendencia, paga: boolean, dataPagamento?: string): Promise<void> {
  if ('cartaoId' in p.alvo) {
    await faturaService.marcar({ cartaoId: p.alvo.cartaoId, competencia: p.competencia }, paga, dataPagamento);
    return;
  }
  await contasService.atualizarLancamento(p.alvo.lancamentoId, { paga, dataPagamento });
}
