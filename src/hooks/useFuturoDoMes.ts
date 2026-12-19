import { useEffect, useMemo, useState } from 'react';
import { comprasService } from '../services/financas';
import { contasService } from '../services/contas';
import { calcularFuturo } from '../lib/financas/futuro';
import { idxParaRef, mesIdx } from '../lib/financas/parcelas';
import { agruparPorMes, mesesAPartirDe } from '../lib/financas/agruparPorMes';
import { competenciaDe, type DadosDoMes } from '../lib/financas/dadosDoMes';
import type { MesFuturo } from '../lib/financas/proximosMeses';
import type { Lancamento } from '../types/contas';
import { chaveDoMes, type MesDaPessoa } from './useDadosDoMes';

const MESES_DO_FUTURO = 12;

interface FuturoLido {
  chave: string;
  lancamentos: Lancamento[];
  cartao: MesFuturo[];
}

export function useFuturoDoMes({ pessoa, ano, mes, versao }: MesDaPessoa, dados: DadosDoMes | null) {
  const [futuroLido, setFuturoLido] = useState<FuturoLido | null>(null);
  const [falhouEm, setFalhouEm] = useState<string | null>(null);
  const chave = pessoa ? chaveDoMes(pessoa, ano, mes) : null;

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    const desta = chaveDoMes(pessoa, ano, mes);
    const refIdx = mesIdx({ ano, mes });
    const de = idxParaRef(refIdx + 1);
    const ate = idxParaRef(refIdx + MESES_DO_FUTURO);
    Promise.all([
      contasService.lancamentos(pessoa.id, competenciaDe(de.ano, de.mes), competenciaDe(ate.ano, ate.mes)),
      comprasService.parcelasDoPeriodo(de, ate, pessoa.nome),
    ])
      .then(([lancamentos, parcelas]) => {
        if (!ativo) return;
        const cartao = mesesAPartirDe(agruparPorMes(parcelas), refIdx + 1, MESES_DO_FUTURO);
        setFuturoLido({ chave: desta, lancamentos, cartao });
        setFalhouEm(null);
      })
      .catch(() => {
        if (ativo) setFalhouEm(desta);
      });
    return () => {
      ativo = false;
    };
  }, [pessoa, ano, mes, versao]);

  const futuro = useMemo(
    () =>
      futuroLido && futuroLido.chave === chave && dados
        ? calcularFuturo(mesIdx({ ano, mes }), futuroLido.lancamentos, futuroLido.cartao, dados.renda)
        : null,
    [futuroLido, chave, dados, ano, mes],
  );

  return { futuro, futuroIndisponivel: falhouEm !== null && falhouEm === chave };
}
