import DirectionsCarFilledOutlinedIcon from '@mui/icons-material/DirectionsCarFilledOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange';
import { KpiCard } from '../../components/ui/KpiCard';
import { StatusPill, TrendPill } from '../../components/ui/StatusPill';
import { Grade } from '../../components/ui/Grade';
import { formatCurrency } from '../../utils/format';
import { Tarifa } from './Cambio';
import { quatroCasas } from './formatos';
import { economiaNoAno, economiaNoMes } from './painel/numerosDoPainel';
import type { DadosDoPainel } from './useDashboardData';

export function Indicadores({ d }: Readonly<{ d: DadosDoPainel }>) {
  const economiaMes = economiaNoMes(d.solarMes, d.tarifa);
  const economiaAno = economiaNoAno(d.solarAno, d.tarifa);
  return (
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
        label={d.fipe && d.fipe.carros.length > 1 ? 'Carros · FIPE' : 'Carro · FIPE'}
        icon={<DirectionsCarFilledOutlinedIcon />}
        tone="violet"
        loading={d.fipeStatus === 'loading'}
        value={d.fipe?.total ? formatCurrency(d.fipe.total, true) : '—'}
        footer={d.fipe?.descricao || 'Cadastre o carro em Casa › Carros'}
      />
    </Grade>
  );
}
