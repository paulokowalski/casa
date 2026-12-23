import { useState } from 'react';
import { Box, Button, Skeleton, Typography, Stack } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill } from '../../components/ui/StatusPill';
import { useAuth } from '../../contexts/AuthContext';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { chartPalette, palette } from '../../styles/tokens';
import { formatCurrency, formatPercent } from '../../utils/format';
import { Forte } from '../../components/ui/Forte';
import { AjustarCategorias } from './AjustarCategorias';
import { barraDosGrupos, larguraDaFaixa, textoSemClassificacao } from './apoioDaComposicao';
import { dentroDaMeta } from './contas';

const COR_ESTILO_DE_VIDA = chartPalette[1];

export function ParaOndeVai() {
  const { visao: v, loading } = useGestaoFinanceira();
  const total = v?.totalMes || 1;
  const grupos = (v?.grupos ?? []).map((g, i) => ({ ...g, cor: chartPalette[i % chartPalette.length] }));

  return (
    <SectionCard
      title="Para onde vai o dinheiro"
      subtitle={v ? `${formatCurrency(v.totalMes)} no mês, por categoria` : undefined}
      sx={{ height: '100%' }}
    >
      {loading && !v ? (
        <Skeleton variant="rounded" height={220} />
      ) : grupos.length === 0 ? (
        <EmptyState message="Nenhuma conta ou gasto no cartão neste mês." />
      ) : (
        <>
          <Box
            sx={{ display: 'flex', height: 14, gap: '2px', mb: 2 }}
            role="img"
            aria-label={grupos.map((g) => `${g.nome} ${formatPercent(g.valor / total)}`).join(', ')}
          >
            {barraDosGrupos(grupos).map((g) => (
              <Box key={g.nome} sx={{ width: `${g.largura}%`, bgcolor: g.cor, borderRadius: '4px' }} />
            ))}
          </Box>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {grupos.map((g) => (
              <Stack
                component="li"
                key={g.nome}
                direction="row"
                spacing={1.5}
                sx={{ alignItems: 'center', py: 1.25, borderTop: `1px solid ${palette.gray[100]}` }}
              >
                <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: g.cor, flexShrink: 0 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {g.nome}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" component="p" noWrap>
                    {g.itens.join(', ')}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                  {formatCurrency(g.valor)}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ width: 44, textAlign: 'right' }}>
                  {formatPercent(g.valor / total)}
                </Typography>
              </Stack>
            ))}
          </Box>
        </>
      )}
    </SectionCard>
  );
}

const CORES_REGRA = [palette.brand[600], COR_ESTILO_DE_VIDA, palette.success[600]];

export function Equilibrio() {
  const {
    visao: v,
    loading,
    casa,
    categoriasDoOrcamento,
    erroDasCategorias,
    recarregarCategorias,
  } = useGestaoFinanceira();
  const { isAdmin } = useAuth();
  const [ajustando, setAjustando] = useState(false);
  const carregando = (loading && !v) || (categoriasDoOrcamento === null && erroDasCategorias === null);
  const semClassificacao = textoSemClassificacao(v?.semClassificacao ?? 0);
  const regra = v?.regra;
  const dentro = regra?.every(dentroDaMeta);

  return (
    <SectionCard
      title="Equilíbrio do orçamento"
      subtitle={`${casa ? 'A renda da casa' : 'Sua renda'} dividida na regra 50/30/20`}
      action={
        regra && !carregando ? (
          <StatusPill tone={dentro ? 'success' : 'warning'}>{dentro ? 'Dentro da meta' : 'Fora da meta'}</StatusPill>
        ) : undefined
      }
      sx={{ height: '100%' }}
    >
      {carregando ? (
        <Skeleton variant="rounded" height={220} />
      ) : !regra ? (
        <EmptyState
          message={
            casa
              ? 'Ninguém tem renda informada neste mês. Escolha a pessoa no filtro para informar.'
              : 'Informe a renda líquida do mês no filtro para ver o equilíbrio do orçamento.'
          }
        />
      ) : (
        <Stack spacing={2.75} sx={{ pt: 0.5 }}>
          {regra.map((r, i) => {
            const ok = dentroDaMeta(r);
            return (
              <Box key={r.nome}>
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <Typography variant="body2">
                    <b>{r.nome}</b>{' '}
                    <Typography component="span" variant="body2" color="text.secondary">
                      · {r.descricao}
                    </Typography>
                  </Typography>
                  <Typography variant="body2">
                    <Forte cor={ok ? 'inherit' : palette.warning[700]}>{formatPercent(r.pct, 1)}</Forte>{' '}
                    <Typography component="span" variant="body2" color="text.secondary">
                      meta {r.acimaEhBom ? '≥' : '≤'} {formatPercent(r.meta)}
                    </Typography>
                  </Typography>
                </Stack>
                <Box sx={{ position: 'relative', mt: 1 }}>
                  <Box sx={{ height: 10, borderRadius: 99, bgcolor: palette.gray[100], overflow: 'hidden' }}>
                    <Box
                      sx={{
                        width: larguraDaFaixa(r.pct),
                        height: '100%',
                        bgcolor: CORES_REGRA[i],
                        borderRadius: 99,
                      }}
                    />
                  </Box>
                  <Box
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      top: -4,
                      left: `${r.meta * 100}%`,
                      width: 2,
                      height: 18,
                      bgcolor: palette.gray[900],
                      borderRadius: 1,
                    }}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                  {formatCurrency(r.valor)} de {formatCurrency(v?.renda ?? 0)}
                </Typography>
              </Box>
            );
          })}
          {semClassificacao && !erroDasCategorias && (
            <Typography variant="body2" color="text.secondary">
              {semClassificacao}
            </Typography>
          )}
        </Stack>
      )}
      {erroDasCategorias && (
        <Box sx={{ mt: 2 }}>
          <AvisoErro
            mensagem={`${erroDasCategorias} Enquanto isso, contas entram como essenciais e cartão como estilo de vida.`}
            tentar={recarregarCategorias}
          />
        </Box>
      )}
      {isAdmin && categoriasDoOrcamento && (
        <Button variant="outlined" onClick={() => setAjustando(true)} sx={{ mt: 2, minHeight: 44 }}>
          Ajustar categorias
        </Button>
      )}
      <AjustarCategorias open={ajustando} onClose={() => setAjustando(false)} />
    </SectionCard>
  );
}
