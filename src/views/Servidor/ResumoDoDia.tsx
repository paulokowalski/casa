import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import { SectionCard } from '../../components/ui/SectionCard';
import type { ServidorDia } from '../../types/servidor';
import { bytes, graus, ms, numero, pct } from './formatos';
import { textoDaCpuLimitada, textoDeHoras, textoDeMinutos } from './seriesDoDia';

export function ResumoHost({ dia }: Readonly<{ dia: ServidorDia }>) {
  const h = dia.resumoHost;
  const r = dia.resumo;
  return (
    <SectionCard title="Sistema no dia" subtitle="Internet, DNS, alertas, backup, pressão e discos">
      <Grade colunas={2} sx={{ gap: 1.5, fontSize: '0.8125rem' }}>
        {h ? (
          <>
            <Total rotulo="Internet fora" valor={textoDeMinutos(h.minutosSemInternet)} />
            <Total
              rotulo="Latência internet média · pico"
              valor={`${ms(h.internetLatencia.media)} · ${ms(h.internetLatencia.max)}`}
            />
            <Total rotulo="DNS falhando" valor={textoDeMinutos(h.minutosDnsFalhando)} />
            <Total rotulo="Tailscale offline" valor={textoDeMinutos(h.minutosTailscaleOffline)} />
            <Total
              rotulo="Minutos com alerta"
              valor={`${h.minutosComAlerta} min (máx. ${h.alertasMax} ao mesmo tempo)`}
            />
            <Total rotulo="Disco desmontado" valor={textoDeMinutos(h.minutosDiscoDesmontado)} />
            <Total rotulo="Backup mais atrasado" valor={textoDeHoras(h.backupIdadeMaxHoras)} />
            <Total rotulo="Containers reiniciados" valor={String(h.containersReinicios ?? 0)} />
            <Total rotulo="Eventos (erros)" valor={`${h.eventos} (${h.eventosErro})`} />
            <Total rotulo="NPU média · pico" valor={`${pct(h.npu.media)} · ${pct(h.npu.max)}`} />
          </>
        ) : (
          <Box sx={{ gridColumn: '1 / -1' }}>
            <Typography variant="caption">Sem amostras do host neste dia (coleta começou em 15/11/2026).</Typography>
          </Box>
        )}
        <Total
          rotulo="Pressão CPU · mem · I/O (pico)"
          valor={`${pct(r.pressaoCpu?.max)} · ${pct(r.pressaoMemoria?.max)} · ${pct(r.pressaoIo?.max)}`}
        />
        <Total rotulo="GPU média · pico" valor={`${pct(r.gpu?.media)} · ${pct(r.gpu?.max)}`} />
        <Total rotulo="CPU limitada por calor" valor={textoDaCpuLimitada(r.minutosCpuLimitada, r.cpuLimiteMin)} />
        <Total
          rotulo="Latência disco média · pico"
          valor={`${ms(r.discoLatencia?.media)} · ${ms(r.discoLatencia?.max)}`}
        />
        <Total rotulo="Disco mais ocupado (pico)" valor={pct(r.discoOcupacaoMax)} />
        <Total rotulo="Erros de rede" valor={r.redeErros === null ? '—' : r.redeErros.toLocaleString('pt-BR')} />
      </Grade>
    </SectionCard>
  );
}

export function Resumo({ dia }: Readonly<{ dia: ServidorDia }>) {
  const r = dia.resumo;
  const linhas = [
    { nome: 'CPU', f: r.cpu, fmt: (v: number | null) => pct(v) },
    { nome: 'Memória', f: r.memoria, fmt: (v: number | null) => pct(v) },
    { nome: 'Temperatura', f: r.temperatura, fmt: graus },
    { nome: 'Carga (1 min)', f: r.carga, fmt: (v: number | null) => numero(v) },
  ];
  return (
    <SectionCard
      title="Resumo do dia"
      subtitle={`${r.amostras.toLocaleString('pt-BR')} amostras de 1 minuto`}
      padding="flush"
    >
      <Table
        size="small"
        sx={{
          '& td:not(:first-of-type), & th:not(:first-of-type)': { whiteSpace: 'nowrap', pl: 1 },
          '& td:not(:first-of-type):not(:last-of-type), & th:not(:first-of-type):not(:last-of-type)': { pr: 1 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell sx={{ pl: { xs: 2, md: 3 } }}>Métrica</TableCell>
            <TableCell align="right">Mínimo</TableCell>
            <TableCell align="right">Média</TableCell>
            <TableCell align="right" sx={{ pr: { xs: 2, md: 3 } }}>
              Máximo
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {linhas.map((l) => (
            <TableRow key={l.nome}>
              <TableCell sx={{ pl: { xs: 2, md: 3 } }}>{l.nome}</TableCell>
              <TableCell align="right">{l.fmt(l.f.min)}</TableCell>
              <TableCell align="right">{l.fmt(l.f.media)}</TableCell>
              <TableCell align="right" sx={{ pr: { xs: 2, md: 3 }, fontWeight: 600 }}>
                {l.fmt(l.f.max)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Grade colunas={2} sx={{ gap: 1.5, px: 3, py: 2, borderTop: 1, borderColor: 'divider', fontSize: '0.8125rem' }}>
        <Total rotulo="Rede ↓ recebido" valor={bytes(r.redeRecebidaBytes)} />
        <Total rotulo="Rede ↑ enviado" valor={bytes(r.redeEnviadaBytes)} />
        <Total rotulo="Disco lido" valor={bytes(r.discoLidoBytes)} />
        <Total rotulo="Disco escrito" valor={bytes(r.discoEscritoBytes)} />
        <Total rotulo="Swap máximo" valor={pct(r.swapMax)} />
        <Total rotulo="iowait médio" valor={pct(r.iowaitMedia)} />
        <Total rotulo="Discos (pico)" valor={graus(r.discoTemperaturaMax)} />
      </Grade>
    </SectionCard>
  );
}

function Total({ rotulo, valor }: Readonly<{ rotulo: string; valor: string }>) {
  return (
    <Box>
      <Typography variant="caption" component="p">
        {rotulo}
      </Typography>
      <Box sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{valor}</Box>
    </Box>
  );
}
