import { Box, Skeleton } from '@mui/material';
import { Secoes } from '../../components/ui/Coluna';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionCard } from '../../components/ui/SectionCard';
import { colors } from '../../styles/colors';
import type { ServidorDia, ServidorResumoDia } from '../../types/servidor';
import { ListaDiscos } from './ListaDiscos';
import { graus, LIMITES, ms, taxa } from './formatos';
import { Grafico } from './Grafico';
import { DOIS_POR_LINHA } from './layoutDoDia';
import { eixoDeGraus, eixoDeMs, eixoDeTaxa, picosDeTemperatura, temperaturasDosDiscos } from './seriesDoDia';

function SemAmostras({ titulo }: Readonly<{ titulo: string }>) {
  return (
    <SectionCard title={titulo}>
      <EmptyState message="Nenhuma amostra gravada neste dia. A coleta acontece a cada minuto." />
    </SectionCard>
  );
}

export function HistoricoDiscos({
  dia,
  carregando,
  dias,
}: Readonly<{ dia: ServidorDia | null; carregando: boolean; dias: ServidorResumoDia[] }>) {
  if (carregando && !dia) return <Skeleton variant="rounded" height={320} />;
  if (!dia || dia.resumo.amostras === 0) return <SemAmostras titulo="Temperatura dos discos" />;

  const s = colors.chart.series;
  const picos = picosDeTemperatura(dias);

  return (
    <Secoes sx={{ opacity: carregando ? 0.6 : 1 }}>
      {dia.serieDiscos.length > 0 ? (
        <Grafico
          titulo="Temperatura dos discos"
          subtitulo={`SMART a cada 5 minutos · HDs: ideal abaixo de ${LIMITES.hd.aviso} °C (linha) · NVMe/SSD até ${LIMITES.ssd.aviso} °C · disco em repouso não é lido`}
          pontos={temperaturasDosDiscos(dia.serieDiscos)}
          dominio={['auto', 'auto']}
          limite={LIMITES.hd.aviso}
          formatar={graus}
          formatarEixo={eixoDeGraus}
          series={dia.serieDiscos.map((d, i) => ({ chave: `d${i}`, nome: d.nome, cor: s[i % s.length] }))}
          altura={{ xs: 240, md: 320 }}
        />
      ) : (
        <SectionCard title="Temperatura dos discos">
          <EmptyState message="Nenhuma leitura de temperatura dos discos neste dia." />
        </SectionCard>
      )}
      <Box sx={DOIS_POR_LINHA}>
        <SectionCard title="Discos no dia" subtitle="Espaço na última medição do dia · temperatura média e máxima">
          <ListaDiscos discos={dia.discos} doDia />
        </SectionCard>
        {picos.length > 1 ? (
          <Grafico
            titulo="Pico de temperatura por dia"
            subtitulo={`Últimos ${picos.length} dias · HDs: ideal abaixo de ${LIMITES.hd.aviso} °C (linha) · NVMe/SSD até ${LIMITES.ssd.aviso} °C`}
            pontos={picos}
            dominio={['auto', 'auto']}
            limite={LIMITES.hd.aviso}
            formatar={graus}
            formatarEixo={eixoDeGraus}
            series={[
              { chave: 'pico', nome: 'Disco mais quente', cor: s[5] },
              { chave: 'hds', nome: 'HD mais quente', cor: s[9], tracejada: true },
            ]}
          />
        ) : (
          <SectionCard title="Pico de temperatura por dia">
            <EmptyState message="Ainda não há dias suficientes." compact />
          </SectionCard>
        )}
      </Box>
      <Grafico
        titulo="Latência e ocupação dos discos"
        subtitulo="Tempo médio por operação · acima de 30 ms (linha) o disco está lento"
        pontos={dia.serie}
        limite={30}
        formatar={(v) => ms(v)}
        formatarEixo={eixoDeMs}
        series={[
          { chave: 'discoLatenciaMs', nome: 'Latência média', cor: s[9] },
          { chave: 'discoLatenciaMaxMs', nome: 'Pior minuto', cor: s[5], tracejada: true },
        ]}
      />
      <Grafico
        titulo="Leitura e escrita"
        subtitulo="Somando os discos"
        pontos={dia.serie}
        formatar={taxa}
        formatarEixo={eixoDeTaxa}
        series={[
          { chave: 'discoLeituraBps', nome: 'Leitura', cor: s[9] },
          { chave: 'discoEscritaBps', nome: 'Escrita', cor: s[7] },
        ]}
      />
    </Secoes>
  );
}
