import { Alert, Box, Skeleton } from '@mui/material';
import ModeFanOutlinedIcon from '@mui/icons-material/ToysOutlined';
import AirOutlinedIcon from '@mui/icons-material/AirOutlined';
import ThermostatOutlinedIcon from '@mui/icons-material/ThermostatOutlined';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { ServidorDisco, VentilacaoAgora } from '../../../types/servidor';
import { dataHora, graus, isoLocal, minutosLegivel } from '../formatos';
import { grade4, gradeAlvos } from './apoio';
import {
  alvosDe,
  cartoesDaTomada,
  maisPerto,
  porcentagemLigadaHoje,
  rodapeDasVentoinhas,
  rodapeDoControle,
  tomDoMaisPerto,
  valorDoMaisPerto,
} from './alvosDaVentilacao';
import { CartaoAlvo } from './CartaoAlvo';

export function Agora({
  v,
  carregando,
  discos,
}: Readonly<{ v: VentilacaoAgora | null; carregando: boolean; discos: ServidorDisco[] }>) {
  const semDados = !v && carregando;
  if (!v && !carregando) return <EmptyState message="Sem leitura da ventilação ainda." />;
  const alvos = v ? alvosDe(v, discos) : [];
  const perto = maisPerto(alvos);
  const { ventoinhas, controle } = cartoesDaTomada(v);
  const pctHoje = v ? porcentagemLigadaHoje(v) : null;
  return (
    <>
      {v?.desatualizado && (
        <Alert severity="warning">
          O Home Assistant não manda leitura desde {dataHora(v.recebidoEm)}. As ventoinhas podem estar sem controle:
          confira se ele está no ar.
        </Alert>
      )}
      <Box sx={grade4}>
        <KpiCard
          label="Ventoinhas"
          icon={<ModeFanOutlinedIcon />}
          loading={semDados}
          tone={ventoinhas.tom}
          value={ventoinhas.rotulo}
          footer={rodapeDasVentoinhas(v, isoLocal(new Date()))}
        />
        <KpiCard
          label="Ligadas hoje"
          icon={<TimerOutlinedIcon />}
          loading={semDados}
          tone="brand"
          value={v ? minutosLegivel(v.minutosLigadaHoje) : '—'}
          footer={v ? `${pctHoje ?? 0}% de ${minutosLegivel(v.minutosComDadosHoje)} com leitura hoje` : undefined}
        />
        <KpiCard
          label="Mais perto de ligar"
          icon={<ThermostatOutlinedIcon />}
          loading={semDados}
          tone={tomDoMaisPerto(perto)}
          value={valorDoMaisPerto(perto)}
          footer={
            perto
              ? `${perto.alvo.nome}: ${graus(perto.alvo.temperatura)} (liga em ${graus(perto.alvo.limite?.liga)})`
              : undefined
          }
        />
        <KpiCard
          label="Controle"
          icon={<AirOutlinedIcon />}
          loading={semDados}
          tone={controle.tom}
          value={controle.rotulo}
          footer={v?.desatualizado ? undefined : rodapeDoControle(v?.leitura.precisa)}
        />
      </Box>
      <SectionCard
        title="Quanto falta para ligar"
        subtitle="Liga quando qualquer um chega no limite; só desliga quando todos ficam abaixo do limite de desligar. Na faixa de espera fica como está."
      >
        {semDados ? (
          <Skeleton variant="rounded" height={160} />
        ) : (
          <Box sx={gradeAlvos}>
            {alvos.map((a) => (
              <CartaoAlvo key={a.id} a={a} />
            ))}
          </Box>
        )}
      </SectionCard>
    </>
  );
}
