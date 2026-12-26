import { useCallback, useState, type ReactNode } from 'react';
import { Alert } from '@mui/material';
import { servidorService } from '../../services/servidor';
import type { ServidorDisco, VentilacaoAgora, VentilacaoDia, VentilacaoResumoDia } from '../../types/servidor';
import { isoLocal } from './formatos';
import { diasAtras } from '../../utils/format';
import { Secao } from './Secao';
import { controleDePedidos } from './controleDePedidos';
import { useAtualizarAoPedir, useRepetir } from './useRepetir';
import { ATUALIZAR_AGORA_MS, ATUALIZAR_HISTORICO_MS, DIAS_NO_GRAFICO, hora } from './ventilacao/apoio';
import { GraficoDia, GraficoDias } from './ventilacao/Graficos';
import { Agora } from './ventilacao/Agora';
import { mensagemDoErro } from '../../utils/erros';

interface VentilacaoProps {
  data: string;
  seletorDia: ReactNode;
  tituloDia: string;
  onSelecionarDia: (data: string) => void;
  /** discos da leitura ao vivo (temperatura de cada HD) */
  discos: ServidorDisco[];
  /** Muda quando o botão "Atualizar agora" do cabeçalho é apertado. */
  pedidoAtualizar: number;
}

export function Ventilacao({
  data,
  seletorDia,
  tituloDia,
  onSelecionarDia,
  discos,
  pedidoAtualizar,
}: Readonly<VentilacaoProps>) {
  const [agora, setAgora] = useState<VentilacaoAgora | null>(null);
  const [carregandoAgora, setCarregandoAgora] = useState(true);
  const [erroAgora, setErroAgora] = useState<string | null>(null);
  const [dia, setDia] = useState<VentilacaoDia | null>(null);
  const [carregandoDia, setCarregandoDia] = useState(true);
  const [erroDia, setErroDia] = useState<string | null>(null);
  const [dias, setDias] = useState<VentilacaoResumoDia[]>([]);
  const [carregandoDias, setCarregandoDias] = useState(true);
  const [erroDias, setErroDias] = useState<string | null>(null);

  const lerAgora = useCallback(() => {
    servidorService
      .ventilacao()
      .then((v) => {
        setAgora(v);
        setErroAgora(null);
      })
      .catch((e: unknown) => setErroAgora(mensagemDoErro(e)))
      .finally(() => setCarregandoAgora(false));
  }, []);

  const [pedidosDoDia] = useState(controleDePedidos);
  const lerDia = useCallback(() => {
    const pedido = pedidosDoDia.iniciar();
    setCarregandoDia(true);
    servidorService
      .ventilacaoDia(data)
      .then((d) => {
        if (!pedidosDoDia.vale(pedido)) return;
        setDia(d);
        setErroDia(null);
      })
      .catch((e: unknown) => {
        if (!pedidosDoDia.vale(pedido)) return;
        setDia(null);
        setErroDia(mensagemDoErro(e));
      })
      .finally(() => pedidosDoDia.vale(pedido) && setCarregandoDia(false));
  }, [data, pedidosDoDia]);

  const lerDias = useCallback(() => {
    setCarregandoDias(true);
    servidorService
      .ventilacaoDias(diasAtras(DIAS_NO_GRAFICO - 1), isoLocal(new Date()))
      .then((d) => {
        setDias(d);
        setErroDias(null);
      })
      .catch((e: unknown) => setErroDias(mensagemDoErro(e)))
      .finally(() => setCarregandoDias(false));
  }, []);

  useRepetir(lerAgora, ATUALIZAR_AGORA_MS);
  useRepetir(lerDia, ATUALIZAR_AGORA_MS);
  useRepetir(lerDias, ATUALIZAR_HISTORICO_MS);
  useAtualizarAoPedir(pedidoAtualizar, lerAgora, lerDia, lerDias);

  const info = agora
    ? `Lido pelo Home Assistant às ${hora(agora.recebidoEm)} · atualiza a cada minuto`
    : 'Atualiza a cada minuto';

  return (
    <>
      <Secao id="ventilacao-agora" titulo="Agora" info={info} erro={erroAgora}>
        <Agora v={agora} carregando={carregandoAgora} discos={discos} />
      </Secao>
      <Secao id="ventilacao-dia" titulo={tituloDia} acao={seletorDia} erro={erroDia}>
        <GraficoDia dia={dia} carregando={carregandoDia} />
        {erroDias && <Alert severity="warning">Tempo ligadas por dia: {erroDias}</Alert>}
        <GraficoDias dias={dias} carregando={carregandoDias} selecionado={data} onSelecionar={onSelecionarDia} />
      </Secao>
    </>
  );
}
