import { useMemo, useState } from 'react';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import { PageHeader } from '../../components/ui/PageHeader';
import { KpiCard } from '../../components/ui/KpiCard';
import { EnergiaProvider, useEnergia } from '../../contexts/EnergiaContext';
import { MONTHS_PT, formatNumber } from '../../utils/format';
import { Filtro } from './Filtro';
import { GraficoBarrasMensal } from './GraficoBarrasMensal';
import { GraficoBarrasDiario } from './GraficoBarrasDiario';
import { GraficoLinhasPotenciaDia } from './GraficoLinhasPotenciaDia';
import { GraficoComparativoAnos } from './GraficoComparativoAnos';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { resumoDoMes } from '../../lib/energia';
import { Grade } from '../../components/ui/Grade';
import { diaPadrao, rodapeDoMes } from './apoio';
import { FaixaDaSaude } from './FaixaDaSaude';
import { CartoesDoRetorno } from './CartoesDoRetorno';

function Energia() {
  const { ano, mes, geracaoDiaria, geracaoMensal, loadingDiaria, loadingMensal, erro } = useEnergia();
  // O dia escolhido vale só para o mês em que foi escolhido: ao trocar de mês, já no mesmo render, volta ao padrão
  // (hoje, no mês atual) e o gráfico do dia não pede o dia velho no mês novo.
  const [escolha, setEscolha] = useState<{ mes: string; dia: number | null } | null>(null);
  const mesDaTela = `${ano}-${mes}`;
  const diaSelecionado = escolha?.mes === mesDaTela ? escolha.dia : diaPadrao(ano, mes, new Date());
  const setDiaSelecionado = (dia: number | null) => setEscolha({ mes: mesDaTela, dia });

  const resumo = useMemo(() => resumoDoMes(geracaoDiaria, geracaoMensal), [geracaoDiaria, geracaoMensal]);

  const nomeMes = MONTHS_PT[Number(mes) - 1];

  return (
    <CorpoDaTela>
      <PageHeader section="Casa" title="Energia Solar" subtitle="Geração dos painéis por ano, mês e dia" />

      <FaixaDaSaude />
      <Filtro />
      {erro && <AvisoErro mensagem={erro} />}

      <Grade colunas={{ xs: 2, lg: 4 }} sx={{ gap: { xs: 1.5, md: 2.5 } }}>
        <KpiCard
          label={`Geração em ${nomeMes}`}
          tone="warning"
          icon={<WbSunnyOutlinedIcon />}
          loading={loadingDiaria}
          value={`${formatNumber(resumo.totalMes, 0)} kWh`}
          footer={rodapeDoMes(ano, mes, resumo.dias, new Date())}
        />
        <KpiCard
          label="Média diária"
          tone="brand"
          icon={<ShowChartIcon />}
          loading={loadingDiaria}
          value={resumo.media !== null ? `${formatNumber(resumo.media)} kWh` : '—'}
        />
        <KpiCard
          label="Melhor dia do mês"
          tone="success"
          icon={<EmojiEventsOutlinedIcon />}
          loading={loadingDiaria}
          value={resumo.melhor ? `${formatNumber(resumo.melhor.geracao)} kWh` : '—'}
          footer={resumo.melhor ? `dia ${resumo.melhor.dia}` : undefined}
        />
        <KpiCard
          label={`Geração em ${ano}`}
          tone="violet"
          icon={<CalendarMonthOutlinedIcon />}
          loading={loadingMensal}
          value={`${formatNumber(resumo.totalAno, 0)} kWh`}
        />
      </Grade>

      <CartoesDoRetorno />

      <Grade colunas={{ xs: 1, lg: 2 }} sx={{ gap: { xs: 2, md: 2.5 } }}>
        <GraficoBarrasMensal />
        <GraficoBarrasDiario diaSelecionado={diaSelecionado} onDiaClick={setDiaSelecionado} />
      </Grade>

      <GraficoLinhasPotenciaDia diaSelecionado={diaSelecionado} />

      <GraficoComparativoAnos />
    </CorpoDaTela>
  );
}

export function EnergiaWithProvider() {
  return (
    <EnergiaProvider>
      <Energia />
    </EnergiaProvider>
  );
}
