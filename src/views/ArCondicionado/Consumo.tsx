import { useMemo, useState } from 'react';
import { Box, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import type { ArResumoDia } from '../../types/arCondicionado';
import { Secao } from '../Servidor/Secao';
import { isoLocal } from '../Servidor/formatos';
import {
  linhasDoPeriodo,
  medidaDoAparelho,
  numerosDoConsumo,
  type Periodo,
  resumoDasLinhas,
  textoDoValor,
} from './periodos';
import {
  aparelhoDaEscolha,
  aparelhosVisiveis,
  corDaSerie,
  tituloDaListaDoConsumo,
  tituloDoGraficoDoConsumo,
  valorDoEixoDoConsumo,
} from './rotulos';
import { DiaDoAr } from './DiaDoAr';

function Escolha<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: Readonly<{ rotulo: string; valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void }>) {
  return (
    <Box sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={valor}
        onChange={(_e, v: T | null) => v && aoMudar(v)}
        aria-label={rotulo}
      >
        {opcoes.map(([id, texto]) => (
          <ToggleButton key={id} value={id} sx={{ px: 1.5, textTransform: 'none', whiteSpace: 'nowrap' }}>
            {texto}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

const PERIODOS: [Periodo, string][] = [
  ['dia', 'Dia'],
  ['mes', 'Mês'],
  ['ano', 'Ano'],
];
const EIXO: Record<Periodo, string> = { dia: 'dia', mes: 'mes', ano: 'ano' };

export function Consumo({
  dias,
  anos,
  erroDias,
  erroAnos,
  nomes,
  tarifa,
}: Readonly<{
  dias: ArResumoDia[] | null;
  anos: ArResumoDia[] | null;
  erroDias: string | null;
  erroAnos: string | null;
  nomes: [string, string][];
  tarifa: number;
}>) {
  const [escolhido, setAparelho] = useState('todos');
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const fonte = periodo === 'dia' ? dias : anos;
  const aparelho = aparelhoDaEscolha(nomes, escolhido);
  const medida = fonte ? medidaDoAparelho(fonte, aparelho) : 'kwh';
  const visiveis = aparelhosVisiveis(nomes, aparelho);
  const mesAtual = isoLocal(new Date()).slice(0, 7);
  const linhas = useMemo(
    () => (fonte ? linhasDoPeriodo(fonte, periodo, medida, aparelho, mesAtual) : null),
    [fonte, periodo, medida, aparelho, mesAtual],
  );
  const resumo = linhas && resumoDasLinhas(linhas, visiveis);
  const cor = (id: string) => corDaSerie(nomes.findIndex(([n]) => n === id));

  return (
    <Secao
      id="ar-consumo"
      titulo="Consumo"
      erro={periodo === 'dia' ? erroDias : erroAnos}
      acao={
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1, minWidth: 0, maxWidth: '100%' }}>
          <Escolha rotulo="Aparelho" valor={aparelho} opcoes={[['todos', 'Todos'], ...nomes]} aoMudar={setAparelho} />
          <Escolha rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} />
        </Stack>
      }
    >
      {!resumo && !(periodo === 'dia' ? erroDias : erroAnos) && <Skeleton variant="rounded" height={320} />}
      {resumo && resumo.total === null && <EmptyState compact message="Sem histórico ainda." />}
      {resumo && linhas && resumo.total !== null && (
        <Stack spacing={2}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 2 }}>
            {numerosDoConsumo(resumo, medida, periodo, tarifa).map((n) => (
              <SectionCard key={n.rotulo}>
                <Box role="group" aria-label={`${n.rotulo}: ${n.valor}`}>
                  <Typography variant="caption">{n.rotulo}</Typography>
                  <Typography variant="h4">{n.valor}</Typography>
                </Box>
              </SectionCard>
            ))}
          </Box>
          <SectionCard>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              <Box sx={{ flex: '999 1 480px', minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {tituloDoGraficoDoConsumo(medida, aparelho)}
                </Typography>
                <Box sx={{ height: { xs: 240, md: 280 } }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={linhas} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey={EIXO[periodo]} {...axisProps} minTickGap={16} />
                      <YAxis
                        {...yAxisProps}
                        width={48}
                        domain={[0, 'auto']}
                        tickFormatter={(v: number) => valorDoEixoDoConsumo(medida, v)}
                      />
                      <Tooltip
                        {...tooltipProps}
                        formatter={(v, nome) => [textoDoValor(Number(v), medida, tarifa), nome]}
                      />
                      {visiveis.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
                      {visiveis.map(([id, nome]) => (
                        <Bar key={id} dataKey={id} name={nome} stackId="h" fill={cor(id)} isAnimationActive={false} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Box>
              {visiveis.length > 1 && (
                <Stack spacing={1.5} sx={{ flex: '1 1 220px' }} aria-label="Consumo por aparelho" role="list">
                  <Typography variant="caption" color="text.secondary">
                    {tituloDaListaDoConsumo(medida)}
                  </Typography>
                  {resumo.partes.map((p) => (
                    <Box key={p.aparelho} role="listitem" aria-label={p.nome}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {p.nome}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {textoDoValor(p.valor, medida, tarifa)} · {p.percentual}%
                        </Typography>
                      </Stack>
                      <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}>
                        <Box sx={{ height: '100%', width: `${p.percentual}%`, bgcolor: cor(p.aparelho) }} />
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </SectionCard>
        </Stack>
      )}
      {aparelho !== 'todos' && (
        <Box sx={{ mt: 2 }}>
          <DiaDoAr aparelho={aparelho} cor={cor(aparelho)} tarifa={tarifa} />
        </Box>
      )}
    </Secao>
  );
}
