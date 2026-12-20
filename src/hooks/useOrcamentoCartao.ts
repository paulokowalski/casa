import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { pessoasService } from '../services/financas';
import { orcamentoCartaoService } from '../services/contas';
import { idDaPessoaPeloNome, orcamentoSemCadastro, type ConsultaCartao } from '../lib/financas/consultaCartao';
import type { OrcamentoCartao } from '../types/contas';
import { mensagemDoErro } from '../utils/erros';

export function useOrcamentoCartao(consulta: ConsultaCartao | null) {
  const { usuario, isAdmin } = useAuth();
  const { notify } = useToast();
  const [orcamentoInfo, setOrcamentoInfo] = useState<OrcamentoCartao | null>(null);
  const [pessoasComId, setPessoasComId] = useState<{ id: number; nome: string }[]>([]);

  useEffect(() => {
    if (!isAdmin) return;
    pessoasService
      .listar()
      .then(setPessoasComId)
      .catch(() => {
        setPessoasComId([]);
        notify('Não foi possível carregar as pessoas; o orçamento fica indisponível.', 'error');
      });
  }, [isAdmin, notify]);

  const pessoaId = idDaPessoaPeloNome(consulta?.pessoa, { isAdmin, usuario, pessoas: pessoasComId });

  useEffect(() => {
    setOrcamentoInfo(null);
    if (!consulta || pessoaId === null) return;
    let ativo = true;
    orcamentoCartaoService
      .obter(Number(consulta.ano), Number(consulta.mes), pessoaId)
      .then((o) => ativo && setOrcamentoInfo(o))
      .catch((e: unknown) => {
        if (ativo) notify(mensagemDoErro(e, 'Não foi possível carregar o orçamento.'), 'error');
      });
    return () => {
      ativo = false;
    };
  }, [consulta, pessoaId, notify]);

  const salvarOrcamento = useCallback(
    async (valor: number | null) => {
      if (!consulta || pessoaId === null) return undefined;
      const r = await orcamentoCartaoService.salvar(
        Number(consulta.ano),
        Number(consulta.mes),
        pessoaId,
        valor && valor > 0 ? valor : null,
      );
      setOrcamentoInfo(r);
      return r;
    },
    [consulta, pessoaId],
  );

  return {
    orcamento: orcamentoInfo?.valor ?? null,
    orcamentoHerdado: Boolean(orcamentoInfo?.herdado),
    orcamentoDoCadastro: Boolean(orcamentoInfo?.doCadastro),
    orcamentoDisponivel: pessoaId !== null,
    orcamentoSemCadastro: orcamentoSemCadastro({
      pessoa: consulta?.pessoa,
      pessoaId,
      isAdmin,
      pessoasLidas: pessoasComId.length,
    }),
    salvarOrcamento,
  };
}
