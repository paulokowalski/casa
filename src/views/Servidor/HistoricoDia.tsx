import { Box, Skeleton } from '@mui/material';
import { Secoes } from '../../components/ui/Coluna';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionCard } from '../../components/ui/SectionCard';
import { colors } from '../../styles/colors';
import type { ServidorDia } from '../../types/servidor';
import { graus, LIMITES, numero, pct, taxa } from './formatos';
import { Grafico } from './Grafico';
import { ListaEventos } from './host/Pecas';
import { DOIS_POR_LINHA } from './layoutDoDia';
import { Resumo, ResumoHost } from './ResumoDoDia';
import { comNpu, eixoDeGraus, eixoDePct, eixoDeTaxa } from './seriesDoDia';

export function HistoricoDia({ dia, carregando }: Readonly<{ dia: ServidorDia | null; carregando: boolean }>) {
  if (carregando && !dia) return <Skeleton variant="rounded" height={320} />;
  if (!dia || dia.resumo.amostras === 0) {
    return (
      <SectionCard title="Histórico do dia">
        <EmptyState message="Nenhuma amostra gravada neste dia. A coleta acontece a cada minuto." />
      </SectionCard>
    );
  }

  const s = colors.chart.series;

  return (
    <Secoes sx={{ opacity: carregando ? 0.6 : 1 }}>
      <Box sx={DOIS_POR_LINHA}>
        <Resumo dia={dia} />
        <ResumoHost dia={dia} />
      </Box>

      <SectionCard
        title="Eventos do dia"
        subtitle="Backups, alertas, quedas, discos, containers, logins, kernel e boots"
      >
        <ListaEventos eventos={dia.eventos} vazio="Nenhum evento neste dia." />
      </SectionCard>

      <Box sx={DOIS_POR_LINHA}>
        <Grafico
          titulo="CPU e memória"
          subtitulo="Média a cada 5 minutos"
          pontos={dia.serie}
          dominio={[0, 100]}
          limite={LIMITES.uso.aviso}
          formatar={(v) => pct(v)}
          formatarEixo={eixoDePct}
          series={[
            { chave: 'cpu', nome: 'CPU', cor: s[0] },
            { chave: 'cpuMax', nome: 'CPU (pico)', cor: s[1], tracejada: true },
            { chave: 'memoria', nome: 'Memória', cor: s[4] },
            { chave: 'swap', nome: 'Swap', cor: s[6], tracejada: true },
          ]}
        />
        <Grafico
          titulo="Temperatura"
          subtitulo="Maior sensor a cada 5 minutos"
          pontos={dia.serie}
          dominio={['auto', 'auto']}
          limite={LIMITES.temperatura.aviso}
          formatar={graus}
          formatarEixo={eixoDeGraus}
          series={[
            { chave: 'temperatura', nome: 'Média', cor: s[3] },
            { chave: 'temperaturaMax', nome: 'Pico', cor: s[5], tracejada: true },
          ]}
        />
        <Grafico
          titulo="Rede"
          subtitulo="Interfaces físicas"
          pontos={dia.serie}
          formatar={taxa}
          formatarEixo={eixoDeTaxa}
          series={[
            { chave: 'redeRecebidaBps', nome: '↓ Recebido', cor: s[2] },
            { chave: 'redeEnviadaBps', nome: '↑ Enviado', cor: s[0] },
          ]}
        />
        <Grafico
          titulo="Pressão (espera por recurso)"
          subtitulo="PSI: % do tempo com tarefa esperando · acima de 10% há disputa"
          pontos={dia.serie}
          limite={10}
          formatar={(v) => pct(v)}
          formatarEixo={eixoDePct}
          series={[
            { chave: 'pressaoCpu', nome: 'CPU', cor: s[0] },
            { chave: 'pressaoMemoria', nome: 'Memória', cor: s[4] },
            { chave: 'pressaoIo', nome: 'Disco (I/O)', cor: s[7] },
          ]}
        />
        <Grafico
          titulo="GPU, NPU e limite da CPU"
          subtitulo="Uso da GPU e NPU · limite de frequência da CPU (abaixo de 100% = calor)"
          pontos={comNpu(dia.serie, dia.serieHost)}
          dominio={[0, 100]}
          formatar={(v) => pct(v)}
          formatarEixo={eixoDePct}
          series={[
            { chave: 'gpu', nome: 'GPU', cor: s[2] },
            { chave: 'npu', nome: 'NPU', cor: s[6] },
            { chave: 'cpuLimite', nome: 'Limite CPU', cor: s[3], tracejada: true },
          ]}
        />
        <Grafico
          titulo="Carga do sistema"
          subtitulo="Load average de 1 minuto (acima do número de núcleos há fila de processos)"
          pontos={dia.serie}
          formatar={(v) => numero(v)}
          formatarEixo={(v) => numero(v, 1)}
          series={[{ chave: 'carga', nome: 'Carga', cor: s[4] }]}
        />
      </Box>
    </Secoes>
  );
}
