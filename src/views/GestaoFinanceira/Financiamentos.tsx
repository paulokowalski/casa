import { useState } from 'react';
import { Box, Button, LinearProgress, Typography } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import { palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import { AntecipacaoDialog } from './Dialogos';
import { ExtratoFinanciamentoDialog } from './ExtratoFinanciamento';

export function Financiamentos() {
  const { visao: v, anteciparParcelas, desfazerAntecipacao } = useGestaoFinanceira();
  const { notify } = useToast();
  const [antecipar, setAntecipar] = useState<Financiamento | null>(null);
  const [desfazer, setDesfazer] = useState<Financiamento | null>(null);
  const [extrato, setExtrato] = useState<string | null>(null);
  const [desfazendo, setDesfazendo] = useState(false);
  const [erroDesfazer, setErroDesfazer] = useState<string | null>(null);
  const lista = v?.financiamentos ?? [];

  async function confirmarDesfazer() {
    if (!desfazer) return;
    setDesfazendo(true);
    setErroDesfazer(null);
    try {
      await desfazerAntecipacao(desfazer.contaId);
      notify(`Antecipação de ${desfazer.descricao} desfeita.`, 'success');
      setDesfazer(null);
    } catch (e) {
      setErroDesfazer(e instanceof Error ? e.message : 'Erro ao desfazer.');
    } finally {
      setDesfazendo(false);
    }
  }
  if (lista.length === 0) return null;

  const saldo = lista.reduce((a, f) => a + f.saldo, 0);
  const porMes = lista.reduce((a, f) => a + f.valor, 0);

  return (
    <>
      <SectionCard
        title="Financiamentos e parcelados"
        subtitle="Quanto falta e quando cada um termina"
        action={
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Saldo restante <b style={{ color: palette.gray[900] }}>{formatCurrency(saldo)}</b>
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Por mês <b style={{ color: palette.gray[900] }}>{formatCurrency(porMes)}</b>
            </Typography>
          </Box>
        }
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 2 }}>
          {lista.map((f) => {
            const termina = f.restantes === 0;
            const pct = (f.parcela + f.antecipadas) / f.total;
            return (
              <Box
                key={f.contaId}
                role="button"
                tabIndex={0}
                aria-label={`Ver todas as parcelas de ${f.descricao}`}
                onClick={() => setExtrato(f.contaId)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                  e.preventDefault();
                  setExtrato(f.contaId);
                }}
                sx={{
                  border: `1px solid ${palette.gray[200]}`,
                  borderRadius: 2.5,
                  p: 2,
                  cursor: 'pointer',
                  transition: 'border-color 120ms, box-shadow 120ms',
                  '&:hover': { borderColor: palette.gray[300], boxShadow: '0 2px 8px rgba(0,0,0,0.35)' },
                  '&:focus-visible': { outline: `2px solid ${palette.brand[500]}`, outlineOffset: 2 },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'flex-start' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {f.descricao}
                  </Typography>
                  <StatusPill tone={termina ? 'success' : pct >= 0.5 ? 'brand' : 'neutral'}>
                    {termina ? 'Termina agora' : pct >= 0.5 ? 'Mais da metade' : 'Em dia'}
                  </StatusPill>
                </Box>
                <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, mt: 1 }}>
                  {formatCurrency(f.valor)}
                  <Typography component="span" variant="body2" sx={{ color: 'text.secondary' }}>
                    {' '}
                    /mês
                  </Typography>
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={pct * 100}
                  color={termina ? 'success' : 'primary'}
                  sx={{ height: 8, mt: 1.5 }}
                  aria-label={`Parcela ${f.parcela} de ${f.total}`}
                />
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Parcela {f.parcela} de {f.total}
                    {f.antecipadas > 0 && ` · ${f.antecipadas} antecipada${f.antecipadas === 1 ? '' : 's'}`}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {termina ? 'termina este mês' : `termina em ${rotuloMesLongo(f.fimIdx).toLowerCase()}`}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                  {termina ? (
                    'Última parcela'
                  ) : (
                    <>
                      Restam <b style={{ color: palette.gray[900] }}>{f.restantes}</b> · {formatCurrency(f.saldo)}
                    </>
                  )}
                </Typography>
                {(f.antecipaveis > 0 || f.antecipadas > 0) && (
                  <Box
                    sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    {f.antecipaveis > 0 && (
                      <Button size="small" variant="outlined" onClick={() => setAntecipar(f)}>
                        Antecipar parcelas
                      </Button>
                    )}
                    {f.antecipadas > 0 && (
                      <Button
                        size="small"
                        color="inherit"
                        onClick={() => {
                          setErroDesfazer(null);
                          setDesfazer(f);
                        }}
                      >
                        Desfazer antecipação
                      </Button>
                    )}
                  </Box>
                )}
              </Box>
            );
          })}
        </Box>
      </SectionCard>
      <ExtratoFinanciamentoDialog contaId={extrato} onClose={() => setExtrato(null)} />
      <AntecipacaoDialog
        financiamento={antecipar}
        onAntecipar={anteciparParcelas}
        onClose={() => setAntecipar(null)}
        onSucesso={(m) => notify(m, 'success')}
      />
      <ConfirmDialog
        open={Boolean(desfazer)}
        title="Desfazer antecipação"
        description={
          desfazer
            ? `As ${desfazer.antecipadas} parcelas antecipadas de ${desfazer.descricao} voltam a ser cobradas nos meses delas. Se você registrou o valor pago, exclua esse gasto à parte.`
            : ''
        }
        confirmLabel="Desfazer"
        destructive
        loading={desfazendo}
        error={erroDesfazer}
        onConfirm={confirmarDesfazer}
        onClose={() => !desfazendo && setDesfazer(null)}
      />
    </>
  );
}
