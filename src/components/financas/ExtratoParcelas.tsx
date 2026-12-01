import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { StatusPill } from '../ui/StatusPill';
import { competenciaAtual, plural, rotuloCompetencia } from '../../lib/financas/extratoParcelas';
import { palette, tones, type Tone } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';

/** Uma parcela no extrato (financiamento ou compra no cartão). */
export interface LinhaExtrato {
  numero: number;
  /** aaaa-mm */
  competencia: string;
  valor: number;
  situacao: string;
  /** Texto da última coluna: "pago em 10/03/2026", "vence em ...". */
  quando: string;
  /** Dica ao passar o mouse na situação. */
  dica?: string;
}

export interface SituacaoExtrato {
  rotulo: string;
  /** Nome no plural para a barra ("pagas", "a vencer"); situações com o mesmo plural viram um trecho só. */
  plural: string;
  tone: Tone;
  /** Linha em cinza: parcela que não é (mais) cobrada. */
  apagada?: boolean;
}

export interface FiltroExtrato {
  id: string;
  rotulo: string;
  situacoes: string[];
}

interface Props {
  totalParcelas: number;
  linhas: LinhaExtrato[];
  /** A ordem é a da barra. */
  situacoes: Record<string, SituacaoExtrato>;
  /** Além de "Todas"; filtro sem nenhuma parcela não aparece. */
  filtros: FiltroExtrato[];
  cabecalho: ReactNode;
  numeros: ReactNode;
}

/** Corpo do extrato: cabeçalho, números, barra da vida, filtros e as parcelas por ano (abre no mês atual). */
export function ExtratoParcelas({ totalParcelas, linhas, situacoes, filtros, cabecalho, numeros }: Readonly<Props>) {
  const [filtro, setFiltro] = useState('todas');
  const lista = useRef<HTMLDivElement | null>(null);
  const linhaAtual = useRef<HTMLTableRowElement | null>(null);
  const atual = competenciaAtual();

  const visiveis = filtros.filter((f) => linhas.some((l) => f.situacoes.includes(l.situacao)));
  const ativo = visiveis.find((f) => f.id === filtro);

  const porAno = useMemo(() => {
    const grupos = new Map<string, LinhaExtrato[]>();
    linhas
      .filter((l) => !ativo || ativo.situacoes.includes(l.situacao))
      .forEach((l) => {
        const ano = l.competencia.slice(0, 4);
        grupos.set(ano, [...(grupos.get(ano) ?? []), l]);
      });
    return [...grupos.entries()];
  }, [linhas, ativo]);

  useEffect(() => {
    const caixa = lista.current;
    const linha = linhaAtual.current;
    if (!caixa || !linha) return;
    const deslocamento = linha.getBoundingClientRect().top - caixa.getBoundingClientRect().top;
    caixa.scrollTop += deslocamento - caixa.clientHeight / 2;
  }, [filtro]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <Box>{cabecalho}</Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5 }}>
        {numeros}
      </Box>

      <BarraDaVida linhas={linhas} situacoes={situacoes} />

      {visiveis.length > 0 && (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={ativo ? filtro : 'todas'}
          onChange={(_ev, f: string | null) => f && setFiltro(f)}
          aria-label="Filtrar parcelas"
        >
          <ToggleButton value="todas">Todas</ToggleButton>
          {visiveis.map((f) => (
            <ToggleButton key={f.id} value={f.id}>
              {f.rotulo}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}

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
          {porAno.map(([ano, doAno]) => (
            <tbody key={ano}>
              <Box component="tr" sx={{ position: 'sticky', top: 0, bgcolor: palette.gray[50], zIndex: 1 }}>
                <Box component="th" colSpan={5} sx={{ textAlign: 'left', px: 1.5, py: 0.75, fontWeight: 600 }}>
                  {ano}
                  <Typography component="span" variant="caption" sx={{ color: 'text.secondary', ml: 1 }}>
                    {plural(doAno.length, 'parcela')} · {formatCurrency(doAno.reduce((a, l) => a + l.valor, 0))}
                  </Typography>
                </Box>
              </Box>
              {doAno.map((l) => {
                const ehAtual = l.competencia === atual;
                const s = situacoes[l.situacao];
                return (
                  <Box
                    component="tr"
                    key={l.numero}
                    ref={ehAtual ? linhaAtual : undefined}
                    sx={{
                      borderTop: `1px solid ${palette.gray[100]}`,
                      bgcolor: ehAtual ? tones.brand.bg : undefined,
                      color: s?.apagada ? 'text.secondary' : undefined,
                      '& td': { px: 1.5, py: 0.75, whiteSpace: 'nowrap' },
                    }}
                  >
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {l.numero}/{totalParcelas}
                    </td>
                    <td>
                      {rotuloCompetencia(l.competencia)}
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
                      {formatCurrency(l.valor)}
                    </td>
                    <td>
                      <StatusPill tone={s?.tone ?? 'neutral'} size="sm" title={l.dica}>
                        {s?.rotulo ?? l.situacao}
                      </StatusPill>
                    </td>
                    <Box component="td" sx={{ color: 'text.secondary' }}>
                      {l.quando}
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

export function NumeroExtrato({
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

function BarraDaVida({
  linhas,
  situacoes,
}: Readonly<{ linhas: LinhaExtrato[]; situacoes: Record<string, SituacaoExtrato> }>) {
  const trechos = new Map<string, { n: number; tone: Tone }>();
  Object.values(situacoes).forEach((s) => {
    if (!trechos.has(s.plural)) trechos.set(s.plural, { n: 0, tone: s.tone });
  });
  linhas.forEach((l) => {
    const s = situacoes[l.situacao];
    const t = s && trechos.get(s.plural);
    if (t) t.n += 1;
  });
  const partes = [...trechos.entries()].filter(([, t]) => t.n > 0);
  const descricao = partes.map(([nome, t]) => `${t.n} ${nome}`).join(', ');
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
        {partes.map(([nome, t]) => (
          <Box key={nome} sx={{ flex: t.n, bgcolor: t.tone === 'brand' ? tones.brand.border : tones[t.tone].solid }} />
        ))}
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.75 }}>
        {descricao}
      </Typography>
    </Box>
  );
}
