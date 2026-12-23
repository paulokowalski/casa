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

export function useFuturoDoMes({ pessoas, ano, mes, versao }: MesDaPessoa, dados: DadosDoMes | null) {
  const [futuroLido, setFuturoLido] = useState<FuturoLido | null>(null);
  const [falhouEm, setFalhouEm] = useState<string | null>(null);
  const chave = pessoas.length > 0 ? chaveDoMes(pessoas, ano, mes) : null;

  useEffect(() => {
    if (pessoas.length === 0) return;
    let ativo = true;
    const desta = chaveDoMes(pessoas, ano, mes);
    const refIdx = mesIdx({ ano, mes });
    const de = idxParaRef(refIdx + 1);
    const ate = idxParaRef(refIdx + MESES_DO_FUTURO);
    Promise.all([
      Promise.all(
        pessoas.map((p) =>
          contasService.lancamentos(p.id, competenciaDe(de.ano, de.mes), competenciaDe(ate.ano, ate.mes)),
        ),
      ),
      Promise.all(pessoas.map((p) => comprasService.parcelasDoPeriodo(de, ate, p.nome))),
    ])
      .then(([lancamentos, parcelas]) => {
        if (!ativo) return;
        const cartao = mesesAPartirDe(agruparPorMes(parcelas.flat()), refIdx + 1, MESES_DO_FUTURO);
        setFuturoLido({ chave: desta, lancamentos: lancamentos.flat(), cartao });
        setFalhouEm(null);
      })
      .catch(() => {
        if (ativo) setFalhouEm(desta);
      });
    return () => {
      ativo = false;
    };
  }, [pessoas, ano, mes, versao]);

  const futuro = useMemo(
    () =>
      futuroLido && futuroLido.chave === chave && dados
        ? calcularFuturo(mesIdx({ ano, mes }), futuroLido.lancamentos, futuroLido.cartao, dados.renda)
        : null,
    [futuroLido, chave, dados, ano, mes],
  );

  return { futuro, futuroIndisponivel: falhouEm !== null && falhouEm === chave };
}
