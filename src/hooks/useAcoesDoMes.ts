import { useCallback, type Dispatch, type SetStateAction } from 'react';
import type { Pessoa } from '../contexts/PessoaContext';
import { contasService, faturaService, rendaService } from '../services/contas';
import { comFaturaPaga, comLancamentoPago, comLancamentoTrocado, mudaSoAPaga } from '../lib/financas/lancamentosDoMes';
import type { DadosDoMes } from '../lib/financas/dadosDoMes';
import type { AntecipacaoInput, Competencia, ContaInput, Fatura, Lancamento, LancamentoInput } from '../types/contas';

interface MesEmEdicao {
  pessoa: Pessoa | null;
  ano: number;
  mes: number;
  competencia: Competencia;
  setDados: Dispatch<SetStateAction<DadosDoMes | null>>;
  recarregar: () => void;
  avisarPagamento: () => void;
}

export function useAcoesDoMes({ pessoa, ano, mes, competencia, setDados, recarregar, avisarPagamento }: MesEmEdicao) {
  const salvarRenda = useCallback(
    async (valor: number | null) => {
      if (!pessoa) return undefined;
      const r = await rendaService.salvar(ano, mes, pessoa.id, valor);
      setDados((d) => (d ? { ...d, renda: r.valor, rendaHerdada: r.herdada, rendaDoCadastro: r.doCadastro } : d));
      return r;
    },
    [pessoa, ano, mes, setDados],
  );

  const salvarConta = useCallback(
    async (input: ContaInput, id?: string) => {
      if (id) await contasService.editar(id, input, competencia);
      else await contasService.criar(input);
      recarregar();
    },
    [competencia, recarregar],
  );

  const excluirConta = useCallback(
    async (id: string, encerrarAPartirDoMes: boolean) => {
      await contasService.excluir(id, encerrarAPartirDoMes ? competencia : undefined);
      recarregar();
    },
    [competencia, recarregar],
  );

  const atualizarLancamento = useCallback(
    async (id: string, input: LancamentoInput) => {
      const soAPaga = mudaSoAPaga(input);
      if (soAPaga) setDados((d) => comLancamentoPago(d, id, Boolean(input.paga)));
      let atualizado: Lancamento;
      try {
        atualizado = await contasService.atualizarLancamento(id, input);
      } catch (e) {
        if (soAPaga) setDados((d) => comLancamentoPago(d, id, !input.paga));
        throw e;
      }
      setDados((d) => comLancamentoTrocado(d, atualizado));
      if (input.valor !== undefined) recarregar();
      else avisarPagamento();
    },
    [setDados, recarregar, avisarPagamento],
  );

  const marcarFatura = useCallback(
    async (fatura: Fatura, paga: boolean) => {
      setDados((d) => comFaturaPaga(d, fatura, paga));
      try {
        await faturaService.marcar(fatura, paga);
      } catch (e) {
        setDados((d) => comFaturaPaga(d, fatura, !paga));
        throw e;
      }
      avisarPagamento();
    },
    [setDados, avisarPagamento],
  );

  const anteciparParcelas = useCallback(
    async (contaId: string, dados: AntecipacaoInput) => {
      await contasService.antecipar(contaId, dados);
      recarregar();
    },
    [recarregar],
  );

  const desfazerAntecipacao = useCallback(
    async (contaId: string) => {
      await contasService.desfazerAntecipacao(contaId);
      recarregar();
    },
    [recarregar],
  );

  return {
    salvarRenda,
    salvarConta,
    excluirConta,
    atualizarLancamento,
    marcarFatura,
    anteciparParcelas,
    desfazerAntecipacao,
  };
}
