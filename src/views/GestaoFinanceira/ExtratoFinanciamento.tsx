import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, CircularProgress, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { StatusPill } from '../../components/ui/StatusPill';
import { contasService } from '../../services/contas';
import { mesIdx, rotuloMesAno, rotuloMesLongo } from '../../lib/financas/parcelas';
import { palette, tones, type Tone } from '../../styles/tokens';
import { formatCurrency, formatDateBR, formatNumber } from '../../utils/format';
import type { ExtratoFinanciamento, ParcelaDoExtrato, SituacaoParcela } from '../../types/contas';

const SITUACAO: Record<SituacaoParcela, { rotulo: string; tone: Tone }> = {
  ANTES_DO_CADASTRO: { rotulo: 'Paga', tone: 'neutral' },
  PAGA: { rotulo: 'Paga', tone: 'success' },
  ANTECIPADA: { rotulo: 'Antecipada', tone: 'info' },
  ATRASADA: { rotulo: 'Atrasada', tone: 'error' },
  A_VENCER: { rotulo: 'A vencer', tone: 'brand' },
  ENCERRADA: { rotulo: 'Encerrada', tone: 'neutral' },
};

type Filtro = 'todas' | 'pagas' | 'aPagar' | 'antecipadas';

const NO_FILTRO: Record<Filtro, (s: SituacaoParcela) => boolean> = {
  todas: () => true,
  pagas: (s) => s === 'PAGA' || s === 'ANTES_DO_CADASTRO',
  aPagar: (s) => s === 'ATRASADA' || s === 'A_VENCER',
  antecipadas: (s) => s === 'ANTECIPADA',
};

const idxDe = (competencia: string) => {
  const [ano, mes] = competencia.split('-').map(Number);
  return mesIdx({ ano, mes });
};

const competenciaAtual = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

interface Props {
  contaId: string | null;
  onClose: () => void;
}

export function ExtratoFinanciamentoDialog({ contaId, onClose }: Readonly<Props>) {
  const [extrato, setExtrato] = useState<ExtratoFinanciamento | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todas');

  useEffect(() => {
    if (!contaId) return;
    let ativo = true;
    setExtrato(null);
    setErro(null);
    setFiltro('todas');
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
      {extrato && <Conteudo extrato={extrato} filtro={filtro} onFiltro={setFiltro} />}
    </Modal>
  );
}

function Conteudo({
  extrato: e,
  filtro,
  onFiltro,
}: Readonly<{ extrato: ExtratoFinanciamento; filtro: Filtro; onFiltro: (f: Filtro) => void }>) {
  const r = e.resumo;
  const aPagar = r.valorAtrasado + r.valorAVencer;
  const atual = competenciaAtual();
  const lista = useRef<HTMLDivElement | null>(null);
  const linhaAtual = useRef<HTMLTableRowElement | null>(null);

  const porAno = useMemo(() => {
    const grupos = new Map<string, ParcelaDoExtrato[]>();
    e.parcelas
      .filter((p) => NO_FILTRO[filtro](p.situacao))
      .forEach((p) => {
        const ano = p.competencia.slice(0, 4);
        grupos.set(ano, [...(grupos.get(ano) ?? []), p]);
      });
    return [...grupos.entries()];
  }, [e.parcelas, filtro]);

  useEffect(() => {
    const caixa = lista.current;
    const linha = linhaAtual.current;
    if (!caixa || !linha) return;
    const deslocamento = linha.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
    caixa.scrollTop += deslocamento - caixa.clientHeight / 2;
  }, [filtro]);

  const detalhes = [
    `${formatCurrency(e.valorParcela)}/mês`,
    `${e.totalParcelas} parcelas`,
    e.jurosMes ? `juros de ${formatNumber(e.jurosMes, 4)}% a.m.` : null,
    e.categoria,
    e.debitoAutomatico ? 'débito automático' : null,
  ].filter(Boolean);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {detalhes.join(' · ')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          De {rotuloMesLongo(idxDe(e.primeiroMes)).toLowerCase()} a {rotuloMesLongo(idxDe(e.ultimoMes)).toLowerCase()}
          {e.ultimoMes !== e.ultimoMesOriginal &&
            ` (pelo contrato, terminaria em ${rotuloMesLongo(idxDe(e.ultimoMesOriginal)).toLowerCase()})`}
        </Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5 }}>
        <Numero rotulo="Valor do contrato" valor={r.valorTotal} detalhe={`${e.totalParcelas} parcelas`} />
        <Numero
          rotulo="Pago"
          valor={r.valorPago}
          detalhe={`${r.pagas} parcela${r.pagas === 1 ? '' : 's'}`}
          tone="success"
        />
        {r.antecipadas > 0 && (
          <Numero
            rotulo="Antecipado"
            valor={r.valorAntecipado}
            detalhe={`${r.antecipadas} parcela${r.antecipadas === 1 ? '' : 's'}, valor cheio`}
            tone="info"
          />
        )}
        <Numero
          rotulo="Falta pagar"
          valor={aPagar}
          detalhe={
            r.atrasadas > 0
              ? `${r.aVencer + r.atrasadas} parcelas · ${r.atrasadas} atrasada${r.atrasadas === 1 ? '' : 's'}`
              : `${r.aVencer} parcela${r.aVencer === 1 ? '' : 's'}`
          }
          tone={r.atrasadas > 0 ? 'error' : 'brand'}
        />
      </Box>

      <BarraDaVida extrato={e} />

      <ToggleButtonGroup
        size="small"
        exclusive
        value={filtro}
        onChange={(_ev, f: Filtro | null) => f && onFiltro(f)}
        aria-label="Filtrar parcelas"
      >
        <ToggleButton value="todas">Todas</ToggleButton>
        <ToggleButton value="pagas">Pagas</ToggleButton>
        <ToggleButton value="aPagar">A pagar</ToggleButton>
        {r.antecipadas > 0 && <ToggleButton value="antecipadas">Antecipadas</ToggleButton>}
      </ToggleButtonGroup>

      <Box
        ref={lista}
        sx={{ maxHeight: 420, overflowY: 'auto', border: `1px solid ${palette.gray[200]}`, borderRadius: 2 }}
      >
        {porAno.length === 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary', p: 2 }}>
            Nenhuma parcela neste filtro.
          </Typography>
        )}
        <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
          {porAno.map(([ano, parcelas]) => (
            <tbody key={ano}>
              <Box component="tr" sx={{ position: 'sticky', top: 0, bgcolor: palette.gray[50], zIndex: 1 }}>
                <Box component="th" colSpan={5} sx={{ textAlign: 'left', px: 1.5, py: 0.75, fontWeight: 600 }}>
                  {ano}
                  <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>
                    {parcelas.length} parcela{parcelas.length === 1 ? '' : 's'} ·{' '}
                    {formatCurrency(parcelas.reduce((a, p) => a + p.valor, 0))}
                  </Typography>
                </Box>
              </Box>
              {parcelas.map((p) => {
                const ehAtual = p.competencia === atual;
                const s = SITUACAO[p.situacao];
                return (
                  <Box
                    component="tr"
                    key={p.numero}
                    ref={ehAtual ? linhaAtual : undefined}
                    sx={{
                      borderTop: `1px solid ${palette.gray[100]}`,
                      bgcolor: ehAtual ? tones.brand.bg : undefined,
                      color: p.situacao === 'ANTECIPADA' || p.situacao === 'ENCERRADA' ? 'text.secondary' : undefined,
                      '& td': { px: 1.5, py: 0.75, whiteSpace: 'nowrap' },
                    }}
                  >
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {p.numero}/{e.totalParcelas}
                    </td>
                    <td>
                      {rotuloMesAno(idxDe(p.competencia))}
                      {ehAtual && (
                        <Typography
                          component="span"
                          variant="caption"
                          sx={{ color: tones.brand.fg, ml: 0.75, fontWeight: 600 }}
                        >
                          este mês
                        </Typography>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCurrency(p.valor)}
                    </td>
                    <td>
                      <StatusPill
                        tone={s.tone}
                        size="sm"
                        title={p.situacao === 'ANTES_DO_CADASTRO' ? 'Antes do cadastro no sistema' : undefined}
                      >
                        {s.rotulo}
                      </StatusPill>
                    </td>
                    <Box component="td" sx={{ color: 'text.secondary' }}>
                      {quando(p)}
                    </Box>
                  </Box>
                );
              })}
            </tbody>
          ))}
        </Box>
      </Box>
    </Box>
  );
}

function quando(p: ParcelaDoExtrato): string {
  if (p.dataPagamento) return `pago em ${formatDateBR(p.dataPagamento)}`;
  if (p.situacao === 'ANTES_DO_CADASTRO') return 'antes do cadastro';
  if (p.situacao === 'ANTECIPADA') return `vencia em ${formatDateBR(p.vencimento)}`;
  if (p.situacao === 'ENCERRADA') return 'não é mais cobrada';
  return `vence em ${formatDateBR(p.vencimento)}`;
}

function Numero({
  rotulo,
  valor,
  detalhe,
  tone,
}: Readonly<{ rotulo: string; valor: number; detalhe: string; tone?: Tone }>) {
  return (
    <Box sx={{ border: `1px solid ${palette.gray[200]}`, borderRadius: 2, p: 1.5 }}>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.75 }}>
        {tone && <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: tones[tone].solid }} />}
        {rotulo}
      </Typography>
      <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {formatCurrency(valor)}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {detalhe}
      </Typography>
    </Box>
  );
}

function BarraDaVida({ extrato: e }: Readonly<{ extrato: ExtratoFinanciamento }>) {
  const r = e.resumo;
  const partes: { n: number; tone: Tone; rotulo: string }[] = [
    { n: r.pagas, tone: 'success', rotulo: 'pagas' },
    { n: r.antecipadas, tone: 'info', rotulo: 'antecipadas' },
    { n: r.atrasadas, tone: 'error', rotulo: 'atrasadas' },
    { n: r.aVencer, tone: 'brand', rotulo: 'a vencer' },
    { n: r.encerradas, tone: 'neutral', rotulo: 'encerradas' },
  ];
  const descricao = partes
    .filter((p) => p.n > 0)
    .map((p) => `${p.n} ${p.rotulo}`)
    .join(', ');
  return (
    <Box>
      <Box
        role="img"
        aria-label={`Parcelas: ${descricao}`}
        sx={{
          display: 'flex',
          height: 10,
          borderRadius: 999,
          overflow: 'hidden',
          bgcolor: palette.gray[100],
          gap: '2px',
        }}
      >
        {partes
          .filter((p) => p.n > 0)
          .map((p) => (
            <Box
              key={p.rotulo}
              sx={{ flex: p.n, bgcolor: p.tone === 'brand' ? tones.brand.border : tones[p.tone].solid }}
            />
          ))}
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.75 }}>
        {descricao}
      </Typography>
    </Box>
  );
}
