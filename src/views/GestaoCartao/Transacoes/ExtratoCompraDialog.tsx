import { useMemo } from 'react';
import { Typography } from '@mui/material';
import { Modal } from '../../../components/ui/Modal';
import { ExtratoParcelas, type SituacaoExtrato } from '../../../components/financas/ExtratoParcelas';
import { NumeroExtrato } from '../../../components/financas/PartesDoExtrato';
import { competenciaAtual, plural, rotuloCompetencia } from '../../../lib/financas/extratoParcelas';
import {
  montarExtratoCompra,
  type ParcelaCartao,
  type SituacaoParcelaCartao,
} from '../../../lib/financas/extratoCompra';
import type { Parcela } from '../../../types/financas';
import { capitalize, formatCurrency, formatDateBR } from '../../../utils/format';

const SITUACOES: Record<SituacaoParcelaCartao, SituacaoExtrato> = {
  COBRADA: { rotulo: 'Cobrada', plural: 'cobradas', tone: 'success' },
  NESTE_MES: { rotulo: 'Neste mês', plural: 'neste mês', tone: 'warning' },
  A_COBRAR: { rotulo: 'A cobrar', plural: 'a cobrar', tone: 'brand' },
  CANCELADA: { rotulo: 'Cancelada', plural: 'canceladas', tone: 'neutral', apagada: true },
};

const FILTROS = [
  { id: 'cobradas', rotulo: 'Cobradas', situacoes: ['COBRADA'] },
  { id: 'aCobrar', rotulo: 'A cobrar', situacoes: ['NESTE_MES', 'A_COBRAR'] },
  { id: 'canceladas', rotulo: 'Canceladas', situacoes: ['CANCELADA'] },
];

function quando(p: ParcelaCartao): string {
  if (p.situacao === 'CANCELADA') return 'não será cobrada';
  if (p.situacao === 'COBRADA') return `cobrada em ${formatDateBR(p.data)}`;
  return `cai em ${formatDateBR(p.data)}`;
}

const soma = (parcelas: ParcelaCartao[]) => Math.round(parcelas.reduce((a, p) => a + p.valor, 0) * 100) / 100;

interface Props {
  parcela: Parcela | null;
  onClose: () => void;
}

/** Todas as parcelas de uma compra parcelada no cartão. */
export function ExtratoCompraDialog({ parcela, onClose }: Readonly<Props>) {
  const extrato = useMemo(() => (parcela ? montarExtratoCompra(parcela, competenciaAtual()) : null), [parcela]);

  return (
    <Modal open={Boolean(parcela)} onClose={onClose} title={extrato ? capitalize(extrato.nome) : ''} maxWidth="md">
      {extrato && <Conteudo key={`${parcela?.id}`} extrato={extrato} />}
    </Modal>
  );
}

function Conteudo({ extrato: e }: Readonly<{ extrato: ReturnType<typeof montarExtratoCompra> }>) {
  const de = (s: SituacaoParcelaCartao[]) => e.parcelas.filter((p) => s.includes(p.situacao));
  const cobradas = de(['COBRADA']);
  const aCobrar = de(['NESTE_MES', 'A_COBRAR']);
  const canceladas = de(['CANCELADA']);
  const ultimaCobrada = e.parcelas[e.parcelasMantidas - 1];

  const detalhes = [
    `${e.totalParcelas}× de ${formatCurrency(e.valorParcela)}`,
    capitalize(e.cartao),
    capitalize(e.pessoa),
    e.categoria && capitalize(e.categoria),
  ].filter(Boolean);

  return (
    <ExtratoParcelas
      totalParcelas={e.totalParcelas}
      linhas={e.parcelas.map((p) => ({
        numero: p.numero,
        competencia: p.competencia,
        valor: p.valor,
        situacao: p.situacao,
        quando: quando(p),
      }))}
      situacoes={SITUACOES}
      filtros={FILTROS}
      cabecalho={
        <>
          <Typography variant="body2" color="text.secondary">
            {detalhes.join(' · ')}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Compra em {formatDateBR(e.dataCompra)} · faturas de {rotuloCompetencia(e.parcelas[0].competencia)} a{' '}
            {rotuloCompetencia(ultimaCobrada.competencia)}
            {e.cancelada &&
              ` (cancelada na parcela ${e.parcelasMantidas}; terminaria em ${rotuloCompetencia(e.parcelas[e.totalParcelas - 1].competencia)})`}
          </Typography>
        </>
      }
      numeros={
        <>
          <NumeroExtrato
            rotulo="Valor da compra"
            valor={e.valorCompra}
            detalhe={
              e.centavosNaPrimeira > 0
                ? `${plural(e.totalParcelas, 'parcela')} · 1ª com ${formatCurrency(e.centavosNaPrimeira)} a mais`
                : plural(e.totalParcelas, 'parcela')
            }
          />
          <NumeroExtrato
            rotulo="Já cobrado"
            valor={soma(cobradas)}
            detalhe={plural(cobradas.length, 'parcela')}
            tone="success"
          />
          {canceladas.length > 0 && (
            <NumeroExtrato
              rotulo="Cancelado"
              valor={soma(canceladas)}
              detalhe={plural(canceladas.length, 'parcela')}
              tone="neutral"
            />
          )}
          <NumeroExtrato
            rotulo="Falta cobrar"
            valor={soma(aCobrar)}
            detalhe={
              aCobrar.length > 0
                ? `${plural(aCobrar.length, 'parcela')} · até ${rotuloCompetencia(aCobrar[aCobrar.length - 1].competencia)}`
                : 'nada'
            }
            tone="brand"
          />
        </>
      }
    />
  );
}
