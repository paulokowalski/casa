import { Box } from '@mui/material';
import DeveloperBoardOutlinedIcon from '@mui/icons-material/DeveloperBoardOutlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import ThermostatOutlinedIcon from '@mui/icons-material/ThermostatOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import ViewInArOutlinedIcon from '@mui/icons-material/ViewInArOutlined';
import WhatshotOutlinedIcon from '@mui/icons-material/WhatshotOutlined';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import { KpiCard } from '../../components/ui/KpiCard';
import type { ServidorAgora } from '../../types/servidor';
import {
  graus,
  ms,
  numero,
  pct,
  tomCarga,
  tomLatencia,
  tomLimiteCpu,
  tomPressao,
  tomTemperatura,
  tomUso,
} from './formatos';
import {
  maiorPressao,
  mediaDaNpu,
  rodapeDaCarga,
  rodapeDaCpu,
  rodapeDaLatencia,
  rodapeDaMemoria,
  rodapeDaNpu,
  rodapeDaPressao,
  rodapeDaTemperatura,
  rodapeDoLimite,
  valorDaLatencia,
  valorDoLimite,
} from './rodapesDoAgora';
import { CartaoDeRedeEDisco, CartaoDeTemperaturas } from './CartoesDoAgora';
import { Secoes } from '../../components/ui/Coluna';
import { Grade } from '../../components/ui/Grade';

const grade4 = {
  display: 'grid',
  gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
  gap: { xs: 1.5, md: 2.5 },
} as const;

export function Agora({
  agora,
  carregando,
  npuPct,
}: Readonly<{ agora: ServidorAgora | null; carregando: boolean; npuPct?: number[] }>) {
  const semDados = !agora && carregando;
  const nucleos = agora?.cpu.nucleos.length ?? 0;
  const pressao = maiorPressao(agora?.pressao);
  const npuMedia = mediaDaNpu(npuPct);
  const rodape = (montar: (a: ServidorAgora) => string | undefined) => (agora ? montar(agora) : undefined);

  return (
    <Secoes>
      <Box sx={grade4}>
        <KpiCard
          label="CPU"
          icon={<DeveloperBoardOutlinedIcon />}
          tone={tomUso(agora?.cpu.usoPct)}
          loading={semDados}
          value={pct(agora?.cpu.usoPct)}
          footer={rodape(rodapeDaCpu)}
        />
        <KpiCard
          label="Memória"
          icon={<MemoryOutlinedIcon />}
          tone={tomUso(agora?.memoria.pct)}
          loading={semDados}
          value={pct(agora?.memoria.pct)}
          footer={rodape(rodapeDaMemoria)}
        />
        <KpiCard
          label="Temperatura"
          icon={<ThermostatOutlinedIcon />}
          tone={tomTemperatura(agora?.temperaturaMax)}
          loading={semDados}
          value={graus(agora?.temperaturaMax)}
          footer={rodape(rodapeDaTemperatura)}
        />
        <KpiCard
          label="Carga (load)"
          icon={<SpeedOutlinedIcon />}
          tone={tomCarga(agora?.carga.min1, nucleos)}
          loading={semDados}
          value={numero(agora?.carga.min1)}
          footer={rodape(rodapeDaCarga)}
        />
      </Box>

      <Box sx={grade4}>
        <KpiCard
          label="Pressão (espera)"
          icon={<HourglassBottomOutlinedIcon />}
          tone={tomPressao(pressao.valor)}
          loading={semDados}
          value={pct(pressao.valor)}
          footer={rodape(rodapeDaPressao)}
        />
        <KpiCard
          label="Limite da CPU"
          icon={<WhatshotOutlinedIcon />}
          tone={tomLimiteCpu(agora?.cpuLimitePct)}
          loading={semDados}
          value={agora ? valorDoLimite(agora) : pct(undefined, 0)}
          footer={rodape(rodapeDoLimite)}
        />
        <KpiCard
          label="Latência dos discos"
          icon={<StorageOutlinedIcon />}
          tone={tomLatencia(agora?.discoLatenciaMs)}
          loading={semDados}
          value={agora ? valorDaLatencia(agora) : ms(undefined)}
          footer={rodape(rodapeDaLatencia)}
        />
        <KpiCard
          label="GPU · NPU"
          icon={<ViewInArOutlinedIcon />}
          tone={tomUso(Math.max(agora?.gpuPct ?? 0, npuMedia ?? 0))}
          loading={semDados}
          value={`${pct(agora?.gpuPct, 0)} · ${pct(npuMedia, 0)}`}
          footer={rodapeDaNpu(npuPct)}
        />
      </Box>

      <Grade colunas={{ xs: 1, md: 2 }} sx={{ gap: { xs: 2, md: 2.5 } }}>
        <CartaoDeTemperaturas agora={agora} semDados={semDados} />
        <CartaoDeRedeEDisco agora={agora} semDados={semDados} />
      </Grade>
    </Secoes>
  );
}
