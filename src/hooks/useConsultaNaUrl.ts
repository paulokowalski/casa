import { useEffect } from 'react';
import type { SetURLSearchParams } from 'react-router-dom';
import { TODOS } from '../services/financas';
import { comParametros } from '../utils/filtrosNaUrl';
import type { ConsultaCartao } from '../lib/financas/consultaCartao';

export function useConsultaNaUrl(consulta: ConsultaCartao | null, isAdmin: boolean, setParams: SetURLSearchParams) {
  useEffect(() => {
    if (!consulta) return;
    const { ano, mes, pessoa, cartao } = consulta;
    setParams(
      (atuais) =>
        comParametros(atuais, {
          ano,
          mes: Number(mes),
          pessoa: isAdmin ? pessoa : null,
          cartao: cartao === TODOS ? null : cartao,
        }) ?? atuais,
      { replace: true },
    );
  }, [consulta, isAdmin, setParams]);
}
