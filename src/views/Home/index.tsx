import { useMemo, useState } from 'react';
import { Box, Button, Skeleton, Typography, useMediaQuery, useTheme, Stack } from '@mui/material';
import DirectionsCarFilledOutlinedIcon from '@mui/icons-material/DirectionsCarFilledOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { KpiCard } from '../../components/ui/KpiCard';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill, TrendPill } from '../../components/ui/StatusPill';
import { colors } from '../../styles/colors';
import { palette } from '../../styles/tokens';
import { MONTHS_PT, MONTHS_SHORT_PT, formatCurrency } from '../../utils/format';
import { MinhasFinancas } from './MinhasFinancas';
import { Saudacao } from './Saudacao';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { ordenarAvisos } from '../../lib/avisos';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { PiholeRapido } from './PiholeRapido';
import { useDashboardData } from './useDashboardData';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { Grade } from '../../components/ui/Grade';
import { kwh, quatroCasas } from './formatos';
import { SolarHoje } from './SolarHoje';
import { Tarifa, LinhaCambio } from './Cambio';
import { ResumoDoDia } from './ResumoDoDia';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';

export function Home() {
  const { usuario, isAdmin } = useAuth();
  const d = useDashboardData(isAdmin);
  const primeiroNome = usuario?.nome.trim().split(/\s+/)[0];
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const { hoje } = d;
  const [versao, setVersao] = useState(0);
  // os avisos e as finanças vêm da leitura dividida com o sino, que já se relê ao voltar para o app
  const { financas, avisos, carregando: carregandoAvisos, recarregar: recarregarAvisos } = useAvisosDoSistema();
  const atualizar = () => {
    d.recarregar();
    setVersao((v) => v + 1);
    recarregarAvisos();
  };
  useAoVoltar(() => {
    d.recarregar();
    setVersao((v) => v + 1);
  });
  const resumo = useMemo(() => ordenarAvisos([avisos, d.insights]), [avisos, d.insights]);

  const dataLonga = new Date(hoje.ano, hoje.mes - 1, hoje.dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const economiaMes = d.solarMes ? d.solarMes.acumulado * d.tarifa : null;
  const economiaAno = d.solarAno ? d.solarAno.atual.reduce((a, b) => a + b, 0) * d.tarifa : null;
  const ytd =
    d.solarAno && d.solarAno.ytdAnterior > 0
      ? (d.solarAno.ytdAtual - d.solarAno.ytdAnterior) / d.solarAno.ytdAnterior
      : null;
  const dadosAno = d.solarAno
    ? MONTHS_SHORT_PT.map((m, i) => ({
        mes: m,
        atual: i < hoje.mes ? d.solarAno!.atual[i] : null,
        anterior: d.solarAno!.anterior[i],
      }))
    : [];

  const grade = (colunas: object) => ({
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', ...colunas },
    gap: { xs: 2, md: 2.5 },
  });

  return (
    <CorpoDaTela>
      <Saudacao
        nome={primeiroNome}
        data={dataLonga}
        avisos={resumo}
        carregando={d.carregandoResumo || carregandoAvisos}
        acoes={
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={atualizar}>
            Atualizar
          </Button>
        }
      />

      {isAdmin && <SolarHoje d={d} celular={celular} aoTentar={atualizar} />}
      {isAdmin && <PiholeRapido versao={versao} />}
      <ResumoDoDia
        insights={resumo}
        carregando={d.carregandoResumo || carregandoAvisos}
        aoResolver={recarregarAvisos}
      />

      <MinhasFinancas financas={financas} />

      {isAdmin && (
        <>
          <Grade
            component="section"
            aria-label="Indicadores"
            colunas={{ xs: 1, sm: 2, lg: 3 }}
            sx={{ gap: { xs: 1.5, md: 2.5 } }}
          >
            <KpiCard
              label="Economia solar no mês"
              icon={<SavingsOutlinedIcon />}
              tone="success"
              loading={d.mesStatus === 'loading'}
              value={economiaMes !== null ? formatCurrency(economiaMes) : '—'}
              footer={
                <>
                  {economiaAno ? <StatusPill>{formatCurrency(economiaAno, true)} no ano</StatusPill> : null}
                  <Tarifa tarifa={d.tarifa} setTarifa={d.setTarifa} />
                </>
              }
            />
            <KpiCard
              label="Dólar comercial"
              icon={<CurrencyExchangeIcon />}
              tone="brand"
              loading={d.cambioStatus === 'loading'}
              value={d.cambios.dolar ? `R$ ${quatroCasas(d.cambios.dolar.valor)}` : '—'}
              footer={
                <>
                  {d.cambios.dolar && <TrendPill value={d.cambios.dolar.variacao / 100} positiveIsGood={false} />}
                  {d.cambios.euro && <span>Euro R$ {quatroCasas(d.cambios.euro.valor)}</span>}
                </>
              }
            />
            <KpiCard
              label="Carro · FIPE"
              icon={<DirectionsCarFilledOutlinedIcon />}
              tone="violet"
              loading={d.fipeStatus === 'loading'}
              value={d.fipe?.atual ? formatCurrency(d.fipe.atual, true) : '—'}
              footer={d.fipe?.descricao || 'Cadastre o carro em Casa › Carros'}
            />
          </Grade>

          {/* no celular os números de cima já bastam; os gráficos ficam nas telas de cada assunto */}
          {!celular && (
            <>
              <Box sx={grade({ lg: 'repeat(2, minmax(0, 1fr))' })}>
                <SectionCard
                  title="Geração no ano"
                  subtitle={
                    d.solarAno?.melhorMes
                      ? `kWh por mês · melhor mês: ${MONTHS_PT[d.solarAno.melhorMes.idx]} (${kwh(d.solarAno.melhorMes.valor, 0)})`
                      : 'kWh por mês'
                  }
                  action={
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}
                      >
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: palette.gray[300] }} />
                        {hoje.ano - 1}
                      </Stack>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}
                      >
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: colors.chart.primary }} />
                        {hoje.ano}
                      </Stack>
                      {ytd !== null && <TrendPill value={ytd} positiveIsGood />}
                    </Stack>
                  }
                >
                  {d.anoStatus === 'loading' ? (
                    <Skeleton variant="rounded" height={230} />
                  ) : !d.solarAno ? (
                    <EmptyState message="Não foi possível carregar a geração do ano." />
                  ) : (
                    <>
                      <Box sx={{ height: { xs: 200, md: 220 } }}>
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                          <BarChart data={dadosAno} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barGap={2}>
                            <CartesianGrid {...gridProps} />
                            <XAxis dataKey="mes" {...axisProps} interval={celular ? 1 : 0} fontSize={11} />
                            <YAxis {...yAxisProps} width={40} />
                            <RTooltip
                              {...tooltipProps}
                              formatter={(v, n) => [
                                kwh(Number(v), 0),
                                n === 'atual' ? String(hoje.ano) : String(hoje.ano - 1),
                              ]}
                            />
                            <Bar dataKey="anterior" fill={palette.gray[300]} radius={[3, 3, 0, 0]} />
                            <Bar dataKey="atual" fill={colors.chart.primary} radius={[3, 3, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      {d.solarMes?.previsao ? (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                          Previsão de {MONTHS_PT[hoje.mes - 1]}: <b>~{kwh(Math.round(d.solarMes.previsao), 0)}</b>
                        </Typography>
                      ) : null}
                    </>
                  )}
                </SectionCard>

                <SectionCard
                  title="Valor do carro (FIPE)"
                  subtitle={d.fipe?.descricao ? `${d.fipe.descricao} · últimos 12 meses` : 'Últimos 12 meses'}
                  action={
                    d.fipe?.variacao12m != null ? (
                      <TrendPill value={d.fipe.variacao12m} positiveIsGood suffix="em 12m" />
                    ) : undefined
                  }
                >
                  {d.fipeStatus === 'loading' ? (
                    <Skeleton variant="rounded" height={230} />
                  ) : !d.fipe || d.fipe.pontos.length < 2 ? (
                    <EmptyState
                      message={
                        d.fipeStatus === 'erro'
                          ? 'Não foi possível carregar o histórico FIPE.'
                          : 'Histórico FIPE insuficiente.'
                      }
                    />
                  ) : (
                    <>
                      <Box sx={{ height: { xs: 180, md: 200 } }}>
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                          <LineChart data={d.fipe.pontos} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                            <CartesianGrid {...gridProps} />
                            <XAxis dataKey="rotulo" {...axisProps} minTickGap={celular ? 30 : 16} />
                            <YAxis
                              {...yAxisProps}
                              width={48}
                              domain={['auto', 'auto']}
                              tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                            />
                            <RTooltip
                              {...tooltipProps}
                              formatter={(v) => [formatCurrency(Number(v)), 'FIPE']}
                              labelFormatter={(l) => `Referência ${l}`}
                            />
                            <Line
                              type="monotone"
                              dataKey="valor"
                              stroke={palette.violet[600]}
                              strokeWidth={2.5}
                              dot={false}
                              activeDot={{ r: 5 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </Box>
                      {d.fipe.perdaMensalMedia !== null && d.fipe.projecao12m !== null && (
                        <Box
                          sx={{
                            mt: 1.5,
                            bgcolor: 'grey.50',
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 2,
                            p: 1.5,
                            fontSize: '0.8125rem',
                          }}
                        >
                          {d.fipe.perdaMensalMedia > 0 ? (
                            <>
                              Depreciação média de <b>{formatCurrency(d.fipe.perdaMensalMedia, true)}/mês</b> · projeção
                              em 12 meses: <b>{formatCurrency(d.fipe.projecao12m, true)}</b>
                            </>
                          ) : (
                            <>
                              O valor se manteve ou subiu no período — média de{' '}
                              <b>+{formatCurrency(-d.fipe.perdaMensalMedia, true)}/mês</b>.
                            </>
                          )}
                        </Box>
                      )}
                    </>
                  )}
                </SectionCard>
              </Box>

              <SectionCard title="Câmbio hoje" subtitle="Cotação atual entre a mínima e a máxima do dia">
                {d.cambioStatus === 'loading' ? (
                  <Skeleton variant="rounded" height={90} />
                ) : d.cambioStatus === 'erro' ? (
                  <EmptyState message="Não foi possível carregar as cotações." compact />
                ) : (
                  <Grade colunas={{ xs: 1, md: 2 }} sx={{ gap: { xs: 2.5, md: 5 } }}>
                    {d.cambios.dolar && <LinhaCambio c={d.cambios.dolar} />}
                    {d.cambios.euro && <LinhaCambio c={d.cambios.euro} />}
                  </Grade>
                )}
              </SectionCard>
            </>
          )}
        </>
      )}
    </CorpoDaTela>
  );
}
