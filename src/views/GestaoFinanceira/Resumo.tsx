import { StatusPill, TrendPill } from '../../components/ui/StatusPill';
import { PainelDoMes, type NumeroDoMes } from '../../components/financas/PainelDoMes';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { fatiasDoMes } from '../../lib/financas/fatiasDoMes';
import type { VisaoMensal } from '../../lib/financas/visaoMensal';
import { formatCurrency, formatDateBR, formatPercent } from '../../utils/format';
import { tomDaSobra } from './contas';

const plural = (n: number, s: string) => `${n} ${s}${n === 1 ? '' : 's'}`;

function rodapeDasContas(v: VisaoMensal | null): string {
  const quantas = plural(v?.qtdContas ?? 0, 'conta');
  return v && v.totalMes > 0 ? `${quantas} · ${formatPercent(v.contasMes / v.totalMes)} do total` : quantas;
}

function rodapeDoAPagar(v: VisaoMensal | null): string {
  if (!v || v.qtdAPagar === 0) return 'Tudo pago';
  const proxima = v.proximoVencimento ? ` · próxima ${formatDateBR(v.proximoVencimento).slice(0, 5)}` : '';
  return plural(v.qtdAPagar, 'conta') + proxima;
}

function numerosDoMes(v: VisaoMensal | null, ondeInformarRenda: string): NumeroDoMes[] {
  return [
    {
      id: 'contas',
      rotulo: 'Contas fixas',
      valor: formatCurrency(v?.contasMes ?? 0),
      rodape: rodapeDasContas(v),
    },
    {
      id: 'cartao',
      rotulo: 'Cartão de crédito',
      valor: formatCurrency(v?.cartaoMes ?? 0),
      rodape: v?.mediaCartao6 ? (
        <>
          <TrendPill value={v.cartaoMes / v.mediaCartao6 - 1} positiveIsGood={false} />
          <span>vs média de 6 meses</span>
        </>
      ) : (
        plural(v?.qtdCartao ?? 0, 'lançamento')
      ),
    },
    {
      id: 'sobra',
      rotulo: 'Sobra do mês',
      valor: v?.sobra != null ? formatCurrency(v.sobra) : 'Informe a renda',
      negativo: v?.sobra != null && v.sobra < 0,
      rodape:
        v?.sobraPct != null ? (
          <>
            <StatusPill tone={tomDaSobra(v.sobraPct)}>{formatPercent(v.sobraPct)} da renda</StatusPill>
            <span>meta: 20%</span>
          </>
        ) : (
          ondeInformarRenda
        ),
    },
    {
      id: 'aPagar',
      rotulo: 'Contas a pagar',
      valor: formatCurrency(v?.aPagar ?? 0),
      rodape: rodapeDoAPagar(v),
    },
  ];
}

export function Resumo() {
  const { visao: v, loading, casa } = useGestaoFinanceira();
  return (
    <PainelDoMes
      rotulo="Indicadores do mês"
      total={formatCurrency(v?.totalMes ?? 0)}
      rodapeDoTotal={
        v?.variacaoTotal != null ? (
          <>
            <TrendPill value={v.variacaoTotal} positiveIsGood={false} />
            <span>vs mês anterior</span>
          </>
        ) : (
          'Contas fixas + cartão'
        )
      }
      fatias={fatiasDoMes(v)}
      numeros={numerosDoMes(v, casa ? 'Escolha a pessoa no filtro' : 'Campo “Renda líquida do mês”')}
      colunas={{ xs: 2, md: 4 }}
      carregando={loading && !v}
    />
  );
}
