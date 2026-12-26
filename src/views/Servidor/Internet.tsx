import { useCallback, useState, type ReactNode } from 'react';
import { Alert, Box, Skeleton } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { servidorService } from '../../services/servidor';
import type { EventoServidor, InternetAgora, InternetDia, ServidorHost, TesteVelocidade } from '../../types/servidor';
import { ListaEventos } from './host/Pecas';
import { Vpn } from './host/Vpn';
import { dataHora, isoLocal } from './formatos';
import { diasAtras } from '../../utils/format';
import { controleDePedidos } from './controleDePedidos';
import { useAtualizarAoPedir, useRepetir } from './useRepetir';
import { Secao } from './Secao';
import { Secoes } from '../../components/ui/Coluna';
import { DIAS_DE_VELOCIDADE, grade3, doisPorLinha } from './internet/apoio';
import { Velocidade } from './internet/Velocidade';
import { ResumoDia, Graficos } from './internet/Dia';
import { Pings, Dns, Conexao } from './internet/Agora';
import { Kpis } from './internet/KpisDaInternet';
import { mensagemDoErro } from '../../utils/erros';

const ATUALIZAR_AGORA_MS = 60_000;
const ATUALIZAR_HISTORICO_MS = 5 * 60_000;

interface InternetProps {
  data: string;
  /** seletor de dia, mostrado no título do histórico */
  seletorDia: ReactNode;
  tituloDia: string;
  host: ServidorHost | null;
  eventos: EventoServidor[] | null;
  erroEventos: string | null;
  onLerEventos: () => void;
  /** Muda quando o botão "Atualizar agora" do cabeçalho é apertado. */
  pedidoAtualizar: number;
}

export function Internet({
  data,
  seletorDia,
  tituloDia,
  host,
  eventos,
  erroEventos,
  onLerEventos,
  pedidoAtualizar,
}: Readonly<InternetProps>) {
  const [agora, setAgora] = useState<InternetAgora | null>(null);
  const [carregandoAgora, setCarregandoAgora] = useState(true);
  const [erroAgora, setErroAgora] = useState<string | null>(null);
  const [dia, setDia] = useState<InternetDia | null>(null);
  const [carregandoDia, setCarregandoDia] = useState(true);
  const [erroDia, setErroDia] = useState<string | null>(null);
  const [testes, setTestes] = useState<TesteVelocidade[]>([]);
  const [carregandoTestes, setCarregandoTestes] = useState(true);
  const [erroTestes, setErroTestes] = useState<string | null>(null);

  const lerAgora = useCallback(() => {
    servidorService
      .internet()
      .then((i) => {
        setAgora(i);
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
      .internetDia(data)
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

  const lerTestes = useCallback(() => {
    servidorService
      .velocidade(diasAtras(DIAS_DE_VELOCIDADE - 1), isoLocal(new Date()))
      .then((t) => {
        setTestes(t);
        setErroTestes(null);
      })
      .catch((e: unknown) => setErroTestes(mensagemDoErro(e)))
      .finally(() => setCarregandoTestes(false));
  }, []);

  useRepetir(lerAgora, ATUALIZAR_AGORA_MS);
  useRepetir(lerDia, ATUALIZAR_HISTORICO_MS);
  useRepetir(lerTestes, ATUALIZAR_HISTORICO_MS);
  useAtualizarAoPedir(pedidoAtualizar, lerAgora, lerDia, lerTestes);

  const eventosInternet = eventos?.filter((e) => e.tipo === 'internet' || e.tipo === 'tailscale') ?? null;
  const info = agora
    ? `Medido às ${dataHora(agora.lidoEm).slice(-5)} · atualiza a cada minuto`
    : 'Atualiza a cada minuto';

  return (
    <>
      <Secao id="internet-agora" titulo="Agora" info={info} erro={erroAgora}>
        <Secoes>
          {agora?.desatualizado && (
            <Alert severity="warning">
              A medição não é atualizada desde {dataHora(agora.lidoEm)}. Verifique: systemctl status
              casa-monitor-internet.timer
            </Alert>
          )}
          <Kpis i={agora} carregando={carregandoAgora} />
          {agora ? (
            <Box sx={grade3}>
              <Pings i={agora} />
              <Dns i={agora} />
              <Conexao i={agora} />
            </Box>
          ) : (
            carregandoAgora && <Skeleton variant="rounded" height={320} />
          )}
        </Secoes>
      </Secao>

      <Secao
        id="internet-velocidade"
        titulo="Velocidade"
        info="Teste pela Cloudflare (speed.cloudflare.com) · ~250 MB por teste"
        erro={erroTestes}
      >
        <Velocidade testes={testes} carregando={carregandoTestes} />
      </Secao>

      <Secao id="internet-dia" titulo={tituloDia} acao={seletorDia} erro={erroDia}>
        {carregandoDia && !dia ? (
          <Skeleton variant="rounded" height={320} />
        ) : !dia || dia.resumo.amostras === 0 ? (
          <SectionCard title="Internet no dia">
            <EmptyState message="Nenhuma medição neste dia (a coleta da internet começou em 21/11/2026)." />
          </SectionCard>
        ) : (
          <Box
            sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 2.5 }, opacity: carregandoDia ? 0.6 : 1 }}
          >
            <Box sx={doisPorLinha}>
              <ResumoDia dia={dia} />
              <SectionCard title="Eventos" subtitle="Últimos 7 dias: quedas, perda de pacotes, IP, velocidade e VPN">
                <ListaEventos
                  eventos={eventosInternet}
                  vazio="Nenhum evento de internet nos últimos 7 dias."
                  erro={erroEventos}
                  tentar={onLerEventos}
                />
              </SectionCard>
            </Box>
            <Graficos dia={dia} />
          </Box>
        )}
      </Secao>

      {host && (
        <Secao id="internet-vpn" titulo="VPN">
          <Vpn h={host} />
        </Secao>
      )}
    </>
  );
}
