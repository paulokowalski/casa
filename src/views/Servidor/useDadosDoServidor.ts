import { useCallback, useRef, useState } from 'react';
import { servidorService } from '../../services/servidor';
import type {
  EventoServidor,
  PrevisaoDeDisco,
  ServidorAgora,
  ServidorDia,
  ServidorHost,
  ServidorResumoDia,
} from '../../types/servidor';
import { diasAtras } from '../../utils/format';
import { isoLocal } from './formatos';
import { useRepetir } from './useRepetir';
import { mensagemDoErro } from '../../utils/erros';

const ATUALIZAR_AGORA_MS = 15_000;
const ATUALIZAR_HISTORICO_MS = 5 * 60_000;
const ATUALIZAR_HOST_A_CADA_GRAVACAO_MS = 60_000;
const DIAS_DE_EVENTOS = 7;
const DIAS_NA_TABELA = 30;

export function useDadosDoServidor(data: string) {
  const [agora, setAgora] = useState<ServidorAgora | null>(null);
  const [carregandoAgora, setCarregandoAgora] = useState(true);
  const [erroAgora, setErroAgora] = useState<string | null>(null);

  const [host, setHost] = useState<ServidorHost | null>(null);
  const [carregandoHost, setCarregandoHost] = useState(true);
  const [erroHost, setErroHost] = useState<string | null>(null);
  const [eventos, setEventos] = useState<EventoServidor[] | null>(null);
  const [erroEventos, setErroEventos] = useState<string | null>(null);
  const [previsoes, setPrevisoes] = useState<PrevisaoDeDisco[]>([]);
  const [erroPrevisoes, setErroPrevisoes] = useState<string | null>(null);

  const [dia, setDia] = useState<ServidorDia | null>(null);
  const [carregandoDia, setCarregandoDia] = useState(true);
  const [dias, setDias] = useState<ServidorResumoDia[]>([]);
  const [carregandoDias, setCarregandoDias] = useState(true);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);

  const lerAgora = useCallback(() => {
    servidorService
      .agora()
      .then((a) => {
        setAgora(a);
        setErroAgora(null);
      })
      .catch((e: unknown) => setErroAgora(mensagemDoErro(e)))
      .finally(() => setCarregandoAgora(false));
  }, []);

  const lerHost = useCallback(() => {
    servidorService
      .host()
      .then((h) => {
        setHost(h);
        setErroHost(null);
      })
      .catch((e: unknown) => setErroHost(mensagemDoErro(e)))
      .finally(() => setCarregandoHost(false));
  }, []);

  const lerEventos = useCallback(() => {
    servidorService
      .eventos(diasAtras(DIAS_DE_EVENTOS - 1), isoLocal(new Date()))
      .then((e) => {
        setEventos(e);
        setErroEventos(null);
      })
      .catch((e: unknown) => setErroEventos(mensagemDoErro(e)));
  }, []);

  const lerPrevisoes = useCallback(() => {
    servidorService
      .previsaoDosDiscos()
      .then((p) => {
        setPrevisoes(p);
        setErroPrevisoes(null);
      })
      .catch((e: unknown) => setErroPrevisoes(mensagemDoErro(e)));
  }, []);

  const ultimoDiaPedido = useRef(0);
  const lerDia = useCallback(() => {
    const pedido = ++ultimoDiaPedido.current;
    const eAUltimaDataPedida = () => pedido === ultimoDiaPedido.current;
    setCarregandoDia(true);
    servidorService
      .dia(data)
      .then((d) => {
        if (!eAUltimaDataPedida()) return;
        setDia(d);
        setErroHistorico(null);
      })
      .catch((e: unknown) => {
        if (!eAUltimaDataPedida()) return;
        setDia(null);
        setErroHistorico(mensagemDoErro(e));
      })
      .finally(() => eAUltimaDataPedida() && setCarregandoDia(false));
  }, [data]);

  const lerDias = useCallback(() => {
    setCarregandoDias(true);
    servidorService
      .dias(diasAtras(DIAS_NA_TABELA - 1), isoLocal(new Date()))
      .then(setDias)
      .catch((e: unknown) => setErroHistorico(mensagemDoErro(e)))
      .finally(() => setCarregandoDias(false));
  }, []);

  useRepetir(lerAgora, ATUALIZAR_AGORA_MS);
  useRepetir(lerHost, ATUALIZAR_HOST_A_CADA_GRAVACAO_MS);
  useRepetir(lerEventos, ATUALIZAR_HOST_A_CADA_GRAVACAO_MS);
  useRepetir(lerPrevisoes, ATUALIZAR_HISTORICO_MS);
  useRepetir(lerDia, ATUALIZAR_HISTORICO_MS);
  useRepetir(lerDias, ATUALIZAR_HISTORICO_MS);

  const lerTudo = () => {
    lerAgora();
    lerHost();
    lerEventos();
    lerPrevisoes();
    lerDia();
    lerDias();
  };

  return {
    agora,
    carregandoAgora,
    erroAgora,
    host,
    carregandoHost,
    erroHost,
    eventos,
    erroEventos,
    lerEventos,
    previsoes,
    erroPrevisoes,
    dia,
    carregandoDia,
    dias,
    carregandoDias,
    erroHistorico,
    lerTudo,
  };
}
