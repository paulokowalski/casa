import { Box, Skeleton, Typography, Stack } from '@mui/material';
import ModeFanOutlinedIcon from '@mui/icons-material/ToysOutlined';
import AirOutlinedIcon from '@mui/icons-material/AirOutlined';
import ThermostatOutlinedIcon from '@mui/icons-material/ThermostatOutlined';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import { KpiCard } from '../../../components/ui/KpiCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { tones, type Tone } from '../../../styles/tokens';
import type { LimiteVentilacao, ServidorDisco, VentilacaoAgora } from '../../../types/servidor';
import { formatDateBR } from '../../../utils/format';
import { graus, isoLocal, minutosLegivel, relativo } from '../formatos';
import { grade4, gradeAlvos, hora } from './apoio';

interface Alvo {
  id: string;
  nome: string;
  detalhe?: string;
  temperatura: number | null;
  limite: LimiteVentilacao | null;
  repouso?: boolean;
}

/** Igual ao binary_sensor do HA: liga a partir de `liga`, desliga abaixo de `desliga`, no meio mantém. */
function situacao(a: Alvo): { rotulo: string; tom: Tone; falta: string } {
  const { liga, desliga } = a.limite ?? { liga: null, desliga: null };
  if (a.repouso) return { rotulo: 'em repouso', tom: 'neutral', falta: 'disco parado, frio' };
  if (a.temperatura === null || liga === null) return { rotulo: 'sem leitura', tom: 'neutral', falta: '—' };
  if (a.temperatura >= liga) return { rotulo: 'liga as ventoinhas', tom: 'error', falta: 'acima do limite' };
  const falta = `faltam ${graus(liga - a.temperatura)} para ligar`;
  if (desliga !== null && a.temperatura >= desliga) return { rotulo: 'faixa de espera', tom: 'warning', falta };
  return { rotulo: 'frio', tom: 'success', falta };
}

/** Barra de 25 °C até 10 °C acima do limite de ligar, com marcas no desliga e no liga. */
function Termometro({ a, tom }: Readonly<{ a: Alvo; tom: Tone }>) {
  const { liga, desliga } = a.limite ?? { liga: null, desliga: null };
  if (liga === null) return null;
  const min = 25;
  const max = liga + 10;
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;
  return (
    <Box sx={{ position: 'relative', height: 8, borderRadius: 4, bgcolor: 'action.hover', mt: 1.5, mb: 2.5 }}>
      {a.temperatura !== null && !a.repouso && (
        <Box
          sx={{ position: 'absolute', inset: 0, width: pos(a.temperatura), borderRadius: 4, bgcolor: tones[tom].solid }}
        />
      )}
      {[
        { v: desliga, rotulo: `${desliga}°` },
        { v: liga, rotulo: `${liga}°` },
      ].map(
        (m) =>
          m.v !== null && (
            <Box key={m.rotulo} sx={{ position: 'absolute', left: pos(m.v), top: -3, transform: 'translateX(-1px)' }}>
              <Box sx={{ width: 2, height: 14, bgcolor: 'text.secondary', borderRadius: 1 }} />
              <Typography
                component="span"
                color="text.secondary"
                sx={{
                  position: 'absolute',
                  top: 15,
                  left: 1,
                  transform: 'translateX(-50%)',
                  fontSize: '0.6875rem',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.rotulo}
              </Typography>
            </Box>
          ),
      )}
    </Box>
  );
}

function CartaoAlvo({ a }: Readonly<{ a: Alvo }>) {
  const s = situacao(a);
  return (
    <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 1.75, minWidth: 0 }}>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle2" component="h3" noWrap>
            {a.nome}
          </Typography>
          {a.detalhe && (
            <Typography variant="caption" color="text.secondary" noWrap component="p">
              {a.detalhe}
            </Typography>
          )}
        </Box>
        <StatusPill size="sm" tone={s.tom}>
          {s.rotulo}
        </StatusPill>
      </Stack>
      <Typography sx={{ mt: 1, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {a.repouso ? '—' : graus(a.temperatura)}
      </Typography>
      <Typography variant="body2" sx={{ color: s.tom === 'error' ? tones.error.fg : 'text.secondary' }}>
        {s.falta}
      </Typography>
      <Termometro a={a} tom={s.tom} />
      <Typography variant="caption" color="text.secondary" component="p">
        liga em {graus(a.limite?.liga)} · desliga abaixo de {graus(a.limite?.desliga)}
      </Typography>
    </Box>
  );
}

function alvosDe(v: VentilacaoAgora, discos: ServidorDisco[]): Alvo[] {
  const l = v.leitura;
  const hds = discos.filter((d) => d.tipo === 'hdd');
  const alvosHd: Alvo[] =
    hds.length > 0
      ? hds.map((d) => ({
          id: `hd-${d.nome}`,
          nome: d.nome,
          detalhe: d.modelo ?? 'HD',
          temperatura: d.temperatura,
          limite: l.limiteHds,
          repouso: d.estadoTemperatura === 'repouso',
        }))
      : [
          {
            id: 'hds',
            nome: 'HDs',
            detalhe: 'o mais quente',
            temperatura: l.hds && l.hds > 0 ? l.hds : null,
            limite: l.limiteHds,
            repouso: l.hds === 0,
          },
        ];
  return [
    ...alvosHd,
    { id: 'nvme', nome: 'NVMe', detalhe: 'SSD do Docker e dos apps', temperatura: l.nvme, limite: l.limiteNvme },
    { id: 'soc', nome: 'Processador (SoC)', detalhe: 'ponto mais quente', temperatura: l.soc, limite: l.limiteSoc },
  ];
}

/** O alvo que está mais perto de ligar as ventoinhas (ou o que já passou do limite). */
function maisPerto(alvos: Alvo[]): { alvo: Alvo; falta: number } | null {
  let melhor: { alvo: Alvo; falta: number } | null = null;
  for (const a of alvos) {
    if (a.repouso || a.temperatura === null || a.limite?.liga == null) continue;
    const falta = a.limite.liga - a.temperatura;
    if (!melhor || falta < melhor.falta) melhor = { alvo: a, falta };
  }
  return melhor;
}

function estadoTomada(t: string | undefined): { rotulo: string; tom: Tone } {
  if (t === 'on') return { rotulo: 'Ligadas', tom: 'info' };
  if (t === 'off') return { rotulo: 'Desligadas', tom: 'neutral' };
  if (t === 'unavailable') return { rotulo: 'Tomada fora do ar', tom: 'error' };
  return { rotulo: 'Desconhecido', tom: 'warning' };
}

export function Agora({
  v,
  carregando,
  discos,
}: Readonly<{ v: VentilacaoAgora | null; carregando: boolean; discos: ServidorDisco[] }>) {
  const semDados = !v && carregando;
  if (!v && !carregando) return <EmptyState message="Sem leitura da ventilação ainda." />;
  const alvos = v ? alvosDe(v, discos) : [];
  const perto = maisPerto(alvos);
  const tomada = estadoTomada(v?.leitura.tomada);
  const pctHoje =
    v && v.minutosComDadosHoje > 0 ? Math.round((v.minutosLigadaHoje / v.minutosComDadosHoje) * 100) : null;
  return (
    <>
      <Box sx={grade4}>
        <KpiCard
          label="Ventoinhas"
          icon={<ModeFanOutlinedIcon />}
          loading={semDados}
          tone={v?.desatualizado ? 'warning' : tomada.tom}
          value={tomada.rotulo}
          footer={
            v?.desatualizado
              ? `sem leitura do Home Assistant ${relativo(v.recebidoEm)}`
              : v?.desde
                ? `desde ${hora(v.desde)}${v.desde.slice(0, 10) === isoLocal(new Date()) ? '' : ` de ${formatDateBR(v.desde.slice(0, 10))}`} (${relativo(v.desde)})`
                : undefined
          }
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
          tone={!perto ? 'neutral' : perto.falta <= 0 ? 'error' : perto.falta <= 3 ? 'warning' : 'success'}
          value={!perto ? '—' : perto.falta <= 0 ? 'Acima do limite' : `Faltam ${graus(perto.falta)}`}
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
          tone={v?.leitura.automatica === false ? 'warning' : 'success'}
          value={v?.leitura.automatica === false ? 'Manual' : 'Automático'}
          footer={
            v?.leitura.precisa === null || v?.leitura.precisa === undefined
              ? undefined
              : v.leitura.precisa
                ? 'o HA quer as ventoinhas ligadas'
                : 'o HA quer as ventoinhas desligadas'
          }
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
