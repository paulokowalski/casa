import { useCallback, useMemo } from 'react';
import { Alert, Box, Skeleton, Stack } from '@mui/material';
import { EmptyState } from '../../components/ui/EmptyState';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArDia, ArResumoDia } from '../../types/arCondicionado';
import { isoLocal } from '../Servidor/formatos';
import { ATUALIZAR_AGORA_MS, ATUALIZAR_HISTORICO_MS } from './apoio';
import { DiaDoAr } from './DiaDoAr';
import { faltasDeMedicao, momentoDe, type MomentoDaLeitura, textoDasFaltas } from './faltaDeMedicao';
import { ehUmDia, type Periodo, semLeiturasNoPeriodo, textoDoPeriodo } from './filtroDePeriodo';
import { inicioDaLeitura, numeroDoSol, numerosPorDia } from './gastoDoMes';
import { GraficoDoConsumo } from './GraficoDoConsumo';
import { Numero } from './Numero';
import {
  comTotal,
  linhasPorDia,
  linhasPorHora,
  medidaDoAparelho,
  numeroDaMaiorHora,
  numeroDaMedia,
  numerosDoConsumo,
  resumoDasLinhas,
} from './periodos';
import { PotenciaDoDia, PotenciaDoPeriodo } from './Potencia';
import { aparelhosVisiveis, corDaSerie, tituloDoGraficoDoConsumo } from './rotulos';
import { useLeitura } from './useLeitura';

interface LeituraDoPeriodo {
  resumos: ArResumoDia[];
  desdeOAnterior: ArResumoDia[];
  dia: ArDia | null;
  lidoEm: MomentoDaLeitura;
}

async function lerPeriodo(periodo: Periodo, hoje: string): Promise<LeituraDoPeriodo> {
  const agora = new Date();
  const lidoEm = momentoDe(agora, isoLocal(agora));
  if (ehUmDia(periodo)) {
    const dia = await arCondicionadoService.dia(periodo.de);
    const resumos = dia.aparelhos.map((a) => a.resumo);
    return { resumos, desdeOAnterior: resumos, dia, lidoEm };
  }
  const desdeOAnterior = await arCondicionadoService.dias(inicioDaLeitura(periodo, hoje), periodo.ate);
  const resumos = desdeOAnterior.filter((r) => r.data >= periodo.de);
  return { resumos, desdeOAnterior, dia: null, lidoEm };
}

function consumoDaLeitura(leitura: LeituraDoPeriodo, periodo: Periodo, aparelho: string, visiveis: [string, string][]) {
  const medida = medidaDoAparelho(leitura.resumos, aparelho);
  const porDia = linhasPorDia(leitura.resumos, periodo, medida, aparelho);
  const barras = comTotal(leitura.dia ? linhasPorHora(leitura.dia, medida, aparelho) : porDia, visiveis);
  const dosVisiveis = (resumos: ArResumoDia[]) => resumos.filter((r) => visiveis.some(([id]) => id === r.aparelho));
  const falta = textoDasFaltas(faltasDeMedicao(dosVisiveis(leitura.resumos), periodo, leitura.lidoEm));
  return {
    medida,
    barras,
    falta,
    resumo: resumoDasLinhas(porDia, visiveis),
    desdeOAnterior: dosVisiveis(leitura.desdeOAnterior),
  };
}

interface ConsumoDoPeriodoProps {
  periodo: Periodo;
  hoje: string;
  aparelho: string;
  nomes: [string, string][];
  tarifa: number;
}

export function ConsumoDoPeriodo({ periodo, hoje, aparelho, nomes, tarifa }: Readonly<ConsumoDoPeriodoProps>) {
  const { de, ate } = periodo;
  const ler = useCallback(() => lerPeriodo({ de, ate }, hoje), [de, ate, hoje]);
  const { valor: leitura, erro } = useLeitura(ler, ehUmDia(periodo) ? ATUALIZAR_AGORA_MS : ATUALIZAR_HISTORICO_MS);
  const lerSol = useCallback(() => arCondicionadoService.sol(de, ate), [de, ate]);
  const { valor: sol, erro: erroDoSol } = useLeitura(lerSol, ATUALIZAR_HISTORICO_MS);
  const visiveis = useMemo(() => aparelhosVisiveis(nomes, aparelho), [nomes, aparelho]);
  const consumo = useMemo(
    () => leitura && consumoDaLeitura(leitura, { de, ate }, aparelho, visiveis),
    [leitura, de, ate, aparelho, visiveis],
  );
  const cor = (id: string) => corDaSerie(nomes.findIndex(([n]) => n === id));
  const texto = textoDoPeriodo(periodo, hoje);

  if (!leitura || !consumo)
    return erro ? <Alert severity="warning">{erro}</Alert> : <Skeleton variant="rounded" height={320} />;

  const { medida, barras, falta, resumo, desdeOAnterior } = consumo;
  if (resumo.media === null) return <EmptyState compact message={semLeiturasNoPeriodo(periodo, hoje)} />;

  const medeEnergia = medida === 'kwh';
  const daMedia = medeEnergia
    ? numerosPorDia(desdeOAnterior, periodo, hoje, resumo.media, tarifa)
    : [numeroDaMedia(resumo.media, medida, tarifa)];
  const numeros = [
    ...numerosDoConsumo(resumo, medida, texto, tarifa),
    ...(leitura.dia ? [numeroDaMaiorHora(barras, medida)] : daMedia),
    ...(medeEnergia ? [numeroDoSol(sol, visiveis, erroDoSol)] : []),
  ];
  const eixo = leitura.dia ? 'hora' : 'dia';
  return (
    <Stack spacing={2}>
      {erro && <Alert severity="warning">{erro}</Alert>}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
          gap: 2,
          '& > :first-of-type, & > :last-of-type:nth-of-type(even)': { gridColumn: { xs: '1 / -1', sm: 'auto' } },
        }}
      >
        {numeros.map((n) => (
          <Numero key={n.rotulo} {...n} />
        ))}
      </Box>
      {falta && <Alert severity="info">{falta}</Alert>}
      <GraficoDoConsumo
        titulo={tituloDoGraficoDoConsumo(medida, eixo, texto)}
        barras={barras}
        eixo={eixo}
        visiveis={visiveis}
        partes={resumo.partes}
        medida={medida}
        tarifa={tarifa}
        cor={cor}
      />
      {leitura.dia ? (
        <PotenciaDoDia dia={leitura.dia} aparelho={aparelho} visiveis={visiveis} cor={cor} />
      ) : (
        <PotenciaDoPeriodo periodo={periodo} aparelho={aparelho} visiveis={visiveis} cor={cor} />
      )}
      {leitura.dia && aparelho !== 'todos' && <DiaDoAr dia={leitura.dia} aparelho={aparelho} />}
    </Stack>
  );
}
