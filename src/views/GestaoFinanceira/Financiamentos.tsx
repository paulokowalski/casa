import { useState } from 'react';
import { Box, Button, LinearProgress, Typography, Stack } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import { palette, shadow } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import type { Pendencia } from '../../lib/financas/pendencias';
import { AntecipacaoDialog } from './AntecipacaoDialog';
import { ExtratoFinanciamentoDialog } from './ExtratoFinanciamento';
import { Forte } from '../../components/ui/Forte';
import { parcelasAtrasadasDe } from './atrasados';
import { andamentoDoFinanciamento, totaisDosFinanciamentos } from './financiamentos';
import { mensagemDoErro } from '../../utils/erros';

export function Financiamentos({ atrasadas }: Readonly<{ atrasadas: Pendencia[] }>) {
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
      setErroDesfazer(mensagemDoErro(e, 'Erro ao desfazer.'));
    } finally {
      setDesfazendo(false);
    }
  }
  if (lista.length === 0) return null;

  const { saldo, porMes } = totaisDosFinanciamentos(lista);

  return (
    <>
      <SectionCard
        title="Financiamentos e parcelados"
        subtitle="Quanto falta e quando cada um termina"
        action={
          <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary">
              Saldo restante <Forte>{formatCurrency(saldo)}</Forte>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Por mês <Forte>{formatCurrency(porMes)}</Forte>
            </Typography>
          </Stack>
        }
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 2 }}>
          {lista.map((f) => {
            const { termina, pct, tom, rotulo, parcelas } = andamentoDoFinanciamento(
              f,
              parcelasAtrasadasDe(f.contaId, atrasadas),
            );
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
                  '&:hover': { borderColor: palette.gray[300], boxShadow: shadow.md },
                  '&:focus-visible': { outline: `2px solid ${palette.brand[500]}`, outlineOffset: 2 },
                }}
              >
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {f.descricao}
                  </Typography>
                  <StatusPill tone={tom}>{rotulo}</StatusPill>
                </Stack>
                {f.pessoas && (
                  <Typography variant="caption" color="text.secondary" component="p">
                    {f.pessoas}
                  </Typography>
                )}
                <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, mt: 1 }}>
                  {formatCurrency(f.valor)}
                  <Typography component="span" variant="body2" color="text.secondary">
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
                <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    {parcelas}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {termina ? 'termina este mês' : `termina em ${rotuloMesLongo(f.fimIdx).toLowerCase()}`}
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {termina ? (
                    'Última parcela'
                  ) : (
                    <>
                      Restam <Forte>{f.restantes}</Forte> · {formatCurrency(f.saldo)}
                    </>
                  )}
                </Typography>
                {(f.antecipaveis > 0 || f.antecipadas > 0) && (
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ flexWrap: 'wrap', mt: 1.5 }}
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
                  </Stack>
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
