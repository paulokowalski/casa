import { useEffect } from 'react';
import { TODOS } from '../services/financas';
import { comParametros } from '../utils/filtrosNaUrl';
import type { ConsultaCartao } from '../lib/financas/consultaCartao';
import type { TrocarParametros } from './useParametrosDaUrl';

export function useConsultaNaUrl(consulta: ConsultaCartao | null, isAdmin: boolean, trocar: TrocarParametros) {
  useEffect(() => {
    if (!consulta) return;
    const { ano, mes, pessoa, cartao } = consulta;
    trocar((atuais) =>
      comParametros(atuais, {
        ano,
        mes: Number(mes),
        pessoa: isAdmin ? pessoa : null,
        cartao: cartao === TODOS ? null : cartao,
      }),
    );
  }, [consulta, isAdmin, trocar]);
}
