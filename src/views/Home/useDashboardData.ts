import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, apiErrorMessage } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { API_URLS } from '../../config/urls';
import type { CurrencyData } from '../../types/api';
import { dateToISO } from '../../utils/format';
import { montarFipe } from './painel/fipe';
import { gerarInsightsDoPainel } from './painel/insights';
import { montarSolarAno, montarSolarHoje, montarSolarMes, pad } from './painel/solar';
import { gravarTarifaLocal, lerTarifa, tarifaLocalPropria, type TarifaApi } from './painel/tarifa';
import type { Cambio, FipeHistorico, Hoje, SolarAno, SolarHoje, SolarMes, Status } from './painel/tipos';

export type * from './painel/tipos';
export { TARIFA_PADRAO, lerTarifa } from './painel/tarifa';

function hojeLocal(): Hoje {
  const d = new Date();
  return {
    ano: d.getFullYear(),
    mes: d.getMonth() + 1,
    dia: d.getDate(),
    hora: d.getHours(),
    iso: dateToISO(d),
  };
}

/** Cotação de uma moeda: a API de câmbio devolve um objeto com uma chave só. Em erro, fica sem dado. */
function useCambio(url: string, ativo: boolean) {
  const [resposta, setResposta] = useState<{ url: string; data: CurrencyData | null } | null>(null);
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, CurrencyData>>) : null))
      .then((d) => vivo && setResposta({ url, data: (d && Object.values(d)[0]) ?? null }))
      .catch(() => vivo && setResposta({ url, data: null }));
    return () => {
      vivo = false;
    };
  }, [url, ativo]);
  return { data: resposta?.data ?? null, carregando: ativo && resposta?.url !== url };
}

const cambioDe = (codigo: Cambio['codigo'], d: CurrencyData | null): Cambio | null =>
  d
    ? {
        codigo,
        valor: Number(d.bid),
        variacao: Number(d.pctChange) || 0,
        minimo: Number(d.low),
        maximo: Number(d.high),
      }
    : null;

/** Geração solar, FIPE e câmbio são só do ADMIN: para os outros nada disso é buscado e os insights não aparecem. */
export function useDashboardData(isAdmin: boolean) {
  // O PWA fica aberto de um dia para o outro: "hoje" é lido de novo a cada carga (abrir, atualizar, voltar à tela).
  const [hoje, setHoje] = useState(hojeLocal);

  const [hojeStatus, setHojeStatus] = useState<Status>('loading');
  const [solarHoje, setSolarHoje] = useState<SolarHoje | null>(null);
  const [mesStatus, setMesStatus] = useState<Status>('loading');
  const [solarMes, setSolarMes] = useState<SolarMes | null>(null);
  const [anoStatus, setAnoStatus] = useState<Status>('loading');
  const [solarAno, setSolarAno] = useState<SolarAno | null>(null);
  const [fipeStatus, setFipeStatus] = useState<Status>('loading');
  const [fipe, setFipe] = useState<FipeHistorico | null>(null);
  const [tarifa, setTarifaState] = useState<number>(lerTarifa);
  const [atualizadoEm, setAtualizadoEm] = useState<Date>(new Date());

  const dolar = useCambio(API_URLS.DOLLAR, isAdmin);
  const euro = useCambio(API_URLS.EURO, isAdmin);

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

  const carregarFipe = useCallback(() => {
    setFipeStatus('loading');
    api
      .get(API_URLS.VEICULOS)
      .then((r) => {
        setFipe(montarFipe(r.data));
        setFipeStatus('ok');
      })
      .catch(() => {
        setFipe(null);
        setFipeStatus('erro');
      });
  }, []);

  const carregar = useCallback(async () => {
    setAtualizadoEm(new Date());
    const dia = hojeLocal();
    setHoje((antes) => (antes.iso === dia.iso && antes.hora === dia.hora ? antes : dia));

    if (!isAdmin) {
      setFipe(null);
      setFipeStatus('ok');
      setSolarHoje(null);
      setSolarMes(null);
      setSolarAno(null);
      setHojeStatus('ok');
      setMesStatus('ok');
      setAnoStatus('ok');
      return;
    }

    carregarFipe();

    setHojeStatus('loading');
    api
      .get(API_URLS.GERACAO_SOLAR(dia.iso))
      .then((r) => {
        setSolarHoje(montarSolarHoje(r.data));
        setHojeStatus('ok');
      })
      .catch(() => {
        setSolarHoje(null);
        setHojeStatus('erro');
      });

    setMesStatus('loading');
    api
      .get(API_URLS.GERACAO_SOLAR_ANO_MES(dia.ano, pad(dia.mes)))
      .then((r) => {
        setSolarMes(montarSolarMes(r.data?.valores, dia));
        setMesStatus('ok');
      })
      .catch(() => {
        setSolarMes(null);
        setMesStatus('erro');
      });

    setAnoStatus('loading');
    Promise.all([
      api
        .get(API_URLS.GERACAO_SOLAR_ANO(dia.ano))
        .then((r) => r.data)
        .catch(() => null),
      api
        .get(API_URLS.GERACAO_SOLAR_ANO(dia.ano - 1))
        .then((r) => r.data)
        .catch(() => []),
    ]).then(([atualBruto, anteriorBruto]) => {
      if (atualBruto === null) {
        setSolarAno(null);
        setAnoStatus('erro');
        return;
      }
      setSolarAno(montarSolarAno(atualBruto, anteriorBruto, dia));
      setAnoStatus('ok');
    });
  }, [isAdmin, carregarFipe]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const cambios = useMemo(
    () => ({ dolar: cambioDe('USD', dolar.data), euro: cambioDe('EUR', euro.data) }),
    [dolar.data, euro.data],
  );
  const cambioStatus: Status = !isAdmin
    ? 'ok'
    : dolar.carregando || euro.carregando
      ? 'loading'
      : !cambios.dolar && !cambios.euro
        ? 'erro'
        : 'ok';

  const insights = useMemo(
    () => gerarInsightsDoPainel({ solarHoje, solarMes, solarAno, fipe, tarifa, hoje }),
    [solarHoje, solarMes, solarAno, fipe, tarifa, hoje],
  );

  const carregandoResumo =
    hojeStatus === 'loading' ||
    mesStatus === 'loading' ||
    anoStatus === 'loading' ||
    fipeStatus === 'loading' ||
    cambioStatus === 'loading';

  return {
    hoje,
    atualizadoEm,
    recarregar: carregar,
    tarifa,
    setTarifa,
    solarHoje,
    hojeStatus,
    solarMes,
    mesStatus,
    solarAno,
    anoStatus,
    fipe,
    fipeStatus,
    cambios,
    cambioStatus,
    insights,
    carregandoResumo,
  };
}
