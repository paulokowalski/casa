import { useEffect, useState } from 'react';
import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import {
  ExtratoParcelas,
  NumeroExtrato,
  type LinhaExtrato,
  type SituacaoExtrato,
} from '../../components/financas/ExtratoParcelas';
import { plural } from '../../lib/financas/extratoParcelas';
import { contasService } from '../../services/contas';
import { mesIdx, rotuloMesLongo } from '../../lib/financas/parcelas';
import { formatCurrency, formatDateBR, formatNumber } from '../../utils/format';
import type { ExtratoFinanciamento, ParcelaDoExtrato, SituacaoParcela } from '../../types/contas';

const SITUACOES: Record<SituacaoParcela, SituacaoExtrato> = {
  PAGA: { rotulo: 'Paga', plural: 'pagas', tone: 'success' },
  ANTES_DO_CADASTRO: { rotulo: 'Paga', plural: 'pagas', tone: 'neutral' },
  ANTECIPADA: { rotulo: 'Antecipada', plural: 'antecipadas', tone: 'info', apagada: true },
  ATRASADA: { rotulo: 'Atrasada', plural: 'atrasadas', tone: 'error' },
  A_VENCER: { rotulo: 'A vencer', plural: 'a vencer', tone: 'brand' },
  ENCERRADA: { rotulo: 'Encerrada', plural: 'encerradas', tone: 'neutral', apagada: true },
};

const FILTROS = [
  { id: 'pagas', rotulo: 'Pagas', situacoes: ['PAGA', 'ANTES_DO_CADASTRO'] },
  { id: 'aPagar', rotulo: 'A pagar', situacoes: ['ATRASADA', 'A_VENCER'] },
  { id: 'antecipadas', rotulo: 'Antecipadas', situacoes: ['ANTECIPADA'] },
];

const mesLongo = (competencia: string) => {
  const [ano, mes] = competencia.split('-').map(Number);
  return rotuloMesLongo(mesIdx({ ano, mes })).toLowerCase();
};

interface Props {
  contaId: string | null;
  onClose: () => void;
}

export function ExtratoFinanciamentoDialog({ contaId, onClose }: Readonly<Props>) {
  const [extrato, setExtrato] = useState<ExtratoFinanciamento | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!contaId) return;
    let ativo = true;
    setExtrato(null);
    setErro(null);
    contasService
      .extrato(contaId)
      .then((e) => ativo && setExtrato(e))
      .catch((e: unknown) => ativo && setErro(e instanceof Error ? e.message : 'Erro ao carregar o extrato.'));
    return () => {
      ativo = false;
    };
  }, [contaId]);

  return (
    <Modal open={Boolean(contaId)} onClose={onClose} title={extrato?.descricao ?? 'Financiamento'} maxWidth="md">
      {erro && <Alert severity="error">{erro}</Alert>}
      {!erro && !extrato && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} aria-label="Carregando o extrato" />
        </Box>
      )}
      {extrato && <Conteudo key={extrato.contaId} extrato={extrato} />}
    </Modal>
  );
}

function Conteudo({ extrato: e }: Readonly<{ extrato: ExtratoFinanciamento }>) {
  const r = e.resumo;
  const detalhes = [
    `${formatCurrency(e.valorParcela)}/mês`,
    `${e.totalParcelas} parcelas`,
    e.jurosMes ? `juros de ${formatNumber(e.jurosMes, 4)}% a.m.` : null,
    e.categoria,
    e.debitoAutomatico ? 'débito automático' : null,
  ].filter(Boolean);

  return (
    <ExtratoParcelas
      totalParcelas={e.totalParcelas}
      linhas={e.parcelas.map(linha)}
      situacoes={SITUACOES}
      filtros={FILTROS}
      cabecalho={
        <>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {detalhes.join(' · ')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            De {mesLongo(e.primeiroMes)} a {mesLongo(e.ultimoMes)}
            {e.ultimoMes !== e.ultimoMesOriginal && ` (pelo contrato, terminaria em ${mesLongo(e.ultimoMesOriginal)})`}
          </Typography>
        </>
      }
      numeros={
        <>
          <NumeroExtrato rotulo="Valor do contrato" valor={r.valorTotal} detalhe={`${e.totalParcelas} parcelas`} />
          <NumeroExtrato rotulo="Pago" valor={r.valorPago} detalhe={plural(r.pagas, 'parcela')} tone="success" />
          {r.antecipadas > 0 && (
            <NumeroExtrato
              rotulo="Antecipado"
              valor={r.valorAntecipado}
              detalhe={`${plural(r.antecipadas, 'parcela')}, valor cheio`}
              tone="info"
            />
          )}
          <NumeroExtrato
            rotulo="Falta pagar"
            valor={r.valorAtrasado + r.valorAVencer}
            detalhe={
              r.atrasadas > 0
                ? `${r.aVencer + r.atrasadas} parcelas · ${plural(r.atrasadas, 'atrasada')}`
                : plural(r.aVencer, 'parcela')
            }
            tone={r.atrasadas > 0 ? 'error' : 'brand'}
          />
        </>
      }
    />
  );
}

function linha(p: ParcelaDoExtrato): LinhaExtrato {
  return {
    numero: p.numero,
    competencia: p.competencia,
    valor: p.valor,
    situacao: p.situacao,
    quando: quando(p),
    dica: p.situacao === 'ANTES_DO_CADASTRO' ? 'Antes do cadastro no sistema' : undefined,
  };
}

function quando(p: ParcelaDoExtrato): string {
  if (p.dataPagamento) return `pago em ${formatDateBR(p.dataPagamento)}`;
  if (p.situacao === 'ANTES_DO_CADASTRO') return 'antes do cadastro';
  if (p.situacao === 'ANTECIPADA') return `vencia em ${formatDateBR(p.vencimento)}`;
  if (p.situacao === 'ENCERRADA') return 'não é mais cobrada';
  return `vence em ${formatDateBR(p.vencimento)}`;
}
