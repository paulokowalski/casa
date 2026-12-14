import { useCallback, useEffect, useRef, useState } from 'react';
import { api, apiErrorMessage } from '../../../services/api';
import { useToast } from '../../../contexts/ToastContext';
import { API_URLS } from '../../../config/urls';
import { gravarTarifaLocal, lerTarifa, tarifaLocalPropria, type TarifaApi } from './tarifa';

/** Tarifa por kWh lida da API (com cópia neste aparelho); a troca grava na API e volta atrás se falhar. */
export function useTarifa(isAdmin: boolean) {
  const [tarifa, setTarifaState] = useState<number>(lerTarifa);
  const { notify } = useToast();
  // a última tarifa que a API confirmou: é para ela que a tela volta se a gravação falhar
  const tarifaGravada = useRef<number | null>(null);

  const setTarifa = useCallback(
    (v: number) => {
      if (!(v > 0)) return;
      setTarifaState(v);
      gravarTarifaLocal(v);
      if (!isAdmin) return;
      api
        .put<TarifaApi>(API_URLS.GERACAO_SOLAR_TARIFA, { reaisPorKwh: v })
        .then(() => {
          tarifaGravada.current = v;
        })
        .catch((e: unknown) => {
          const anterior = tarifaGravada.current;
          if (anterior !== null) {
            setTarifaState(anterior);
            gravarTarifaLocal(anterior);
          }
          notify(
            `${apiErrorMessage(e, 'Não foi possível gravar a tarifa.')} ${anterior !== null ? 'A tarifa voltou ao valor anterior.' : 'Ela ficou só neste aparelho.'}`,
            'error',
          );
        });
    },
    [isAdmin, notify],
  );

  useEffect(() => {
    if (!isAdmin) return;
    let ativo = true;
    api
      .get<TarifaApi>(API_URLS.GERACAO_SOLAR_TARIFA)
      .then(({ data }) => {
        if (!ativo) return;
        const daApi = Number(data.reaisPorKwh);
        if (daApi > 0) {
          tarifaGravada.current = daApi;
          setTarifaState(daApi);
          gravarTarifaLocal(daApi);
          return;
        }
        // tarifa que só existia neste aparelho (antes de ir para a API): leva para a API uma vez
        const local = tarifaLocalPropria();
        if (local)
          api
            .put<TarifaApi>(API_URLS.GERACAO_SOLAR_TARIFA, { reaisPorKwh: local })
            .then(() => {
              tarifaGravada.current = local;
            })
            .catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [isAdmin]);

  return { tarifa, setTarifa };
}
