import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, apiErrorMessage } from '../services/api';
import { API_URLS } from '../config/urls';
import { useSearchParams } from 'react-router-dom';
import { anoMesDaUrl, comParametros } from '../utils/filtrosNaUrl';
import { MONTHS_SHORT_PT } from '../utils/format';
import {
  curvaDoDia,
  geracaoDoMesPorDia,
  geracaoPorMes,
  type GeracaoDia,
  type GeracaoDiaApi,
  type GeracaoMesApi,
  type PotenciaPonto,
} from '../lib/energia';

export type { GeracaoDia, PotenciaPonto } from '../lib/energia';

export interface GeracaoMes {
  mes: string;
  geracao: number;
}

interface EnergiaContextValue {
  ano: string;
  mes: string;
  setAno: (ano: string) => void;
  setMes: (mes: string) => void;
  geracaoMensal: GeracaoMes[];
  geracaoDiaria: GeracaoDia[];
  potenciaDia: PotenciaPonto[];
  geracaoDoDia: number | null;
  loadingMensal: boolean;
  loadingDiaria: boolean;
  loadingPotencia: boolean;
  /** Mensagem quando a geração não pôde ser lida: a tela avisa em vez de mostrar 0 kWh. */
  erro: string | null;
  carregarPotenciaDia: (dia: number) => Promise<void>;
}

const EnergiaContext = createContext<EnergiaContextValue | null>(null);

export const ANO_INICIAL_ENERGIA = 2024;

export function EnergiaProvider({ children }: Readonly<{ children: ReactNode }>) {
  const hoje = new Date();
  const [params, setParams] = useSearchParams();
  const [ano, setAno] = useState(() => String((anoMesDaUrl(params) ?? { ano: hoje.getFullYear() }).ano));
  const [mes, setMes] = useState(() =>
    String((anoMesDaUrl(params) ?? { mes: hoje.getMonth() + 1 }).mes).padStart(2, '0'),
  );

  useEffect(() => {
    setParams((atuais) => comParametros(atuais, { ano, mes: Number(mes) }) ?? atuais, { replace: true });
  }, [ano, mes, setParams]);

  const [geracaoMensal, setGeracaoMensal] = useState<GeracaoMes[]>([]);
  const [geracaoDiaria, setGeracaoDiaria] = useState<GeracaoDia[]>([]);
  const [potenciaDia, setPotenciaDia] = useState<PotenciaPonto[]>([]);
  const [geracaoDoDia, setGeracaoDoDia] = useState<number | null>(null);
  const [loadingMensal, setLoadingMensal] = useState(false);
  const [loadingDiaria, setLoadingDiaria] = useState(false);
  const [loadingPotencia, setLoadingPotencia] = useState(false);
  const [erroMensal, setErroMensal] = useState<string | null>(null);
  const [erroDiaria, setErroDiaria] = useState<string | null>(null);
  const [erroPotencia, setErroPotencia] = useState<string | null>(null);
  const ultimoPedidoDoDia = useRef(0);

  useEffect(() => {
    let ativo = true;
    setLoadingMensal(true);
    setErroMensal(null);
    api
      .get<GeracaoMesApi[]>(API_URLS.GERACAO_SOLAR_ANO(ano))
      .then((res) => {
        const porMes = geracaoPorMes(res.data);
        if (ativo) setGeracaoMensal(MONTHS_SHORT_PT.map((m, i) => ({ mes: m, geracao: porMes[i] })));
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setGeracaoMensal([]);
        setErroMensal(apiErrorMessage(error, 'Não foi possível carregar a geração do ano.'));
      })
      .finally(() => ativo && setLoadingMensal(false));
    return () => {
      ativo = false;
    };
  }, [ano]);

  useEffect(() => {
    let ativo = true;
    setLoadingDiaria(true);
    setErroDiaria(null);
    api
      .get<{ valores?: unknown }>(API_URLS.GERACAO_SOLAR_ANO_MES(ano, mes))
      .then((res) => {
        if (ativo) setGeracaoDiaria(geracaoDoMesPorDia(res.data?.valores, Number(ano), Number(mes)));
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setGeracaoDiaria([]);
        setErroDiaria(apiErrorMessage(error, 'Não foi possível carregar a geração do mês.'));
      })
      .finally(() => ativo && setLoadingDiaria(false));
    return () => {
      ativo = false;
    };
  }, [ano, mes]);

  const carregarPotenciaDia = useCallback(
    async (dia: number) => {
      // Só a resposta do último dia pedido vale: tocar no dia 5 e logo no 6 não deixa a curva do 5 no título do 6.
      const pedido = ++ultimoPedidoDoDia.current;
      const vale = () => pedido === ultimoPedidoDoDia.current;
      setLoadingPotencia(true);
      setErroPotencia(null);
      try {
        const data = `${ano}-${mes}-${String(dia).padStart(2, '0')}`;
        const res = await api.get<GeracaoDiaApi>(API_URLS.GERACAO_SOLAR(data));
        if (!vale()) return;
        const { curva, kwh } = curvaDoDia(res.data);
        setPotenciaDia(curva);
        setGeracaoDoDia(kwh);
      } catch (error) {
        if (!vale()) return;
        setPotenciaDia([]);
        setGeracaoDoDia(null);
        setErroPotencia(apiErrorMessage(error, 'Não foi possível carregar a curva do dia.'));
      } finally {
        if (vale()) setLoadingPotencia(false);
      }
    },
    [ano, mes],
  );

  const value = useMemo(
    () => ({
      ano,
      mes,
      setAno,
      setMes,
      geracaoMensal,
      geracaoDiaria,
      potenciaDia,
      geracaoDoDia,
      loadingMensal,
      loadingDiaria,
      loadingPotencia,
      erro: erroMensal ?? erroDiaria ?? erroPotencia,
      carregarPotenciaDia,
    }),
    [
      ano,
      mes,
      geracaoMensal,
      geracaoDiaria,
      potenciaDia,
      geracaoDoDia,
      loadingMensal,
      loadingDiaria,
      loadingPotencia,
      erroMensal,
      erroDiaria,
      erroPotencia,
      carregarPotenciaDia,
    ],
  );

  return <EnergiaContext.Provider value={value}>{children}</EnergiaContext.Provider>;
}

export function useEnergia(): EnergiaContextValue {
  const ctx = useContext(EnergiaContext);
  if (!ctx) throw new Error('useEnergia deve ser usado dentro de <EnergiaProvider>');
  return ctx;
}
