import type { ReactNode } from 'react';
import { Box, IconButton, Link, Skeleton, Typography, Stack } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { SectionCard } from '../../../components/ui/SectionCard';
import type { FiltroConsultasPihole, ItemRankingPihole, RankingPihole, TipoDominio } from '../../../types/pihole';
import { grade3, numeroBR } from './rotulos';

export type PedirRegra = (dominio: string, tipo: TipoDominio) => void;

interface ListaRankingProps {
  itens: ItemRankingPihole[];
  vazio: string;
  aoClicar: (item: ItemRankingPihole) => void;
  dicaClique: string;
  acao?: { dica: string; icone: ReactNode; aoClicar: (item: ItemRankingPihole) => void };
}

function ListaRanking({ itens, vazio, aoClicar, dicaClique, acao }: Readonly<ListaRankingProps>) {
  if (itens.length === 0) return <Typography variant="caption">{vazio}</Typography>;
  const maior = Math.max(...itens.map((i) => i.consultas), 1);
  return (
    <Stack component="ol" spacing={0.75} sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {itens.map((item) => (
        <Stack component="li" key={`${item.nome}-${item.ip}`} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', fontSize: '0.8125rem' }}>
              <Link
                component="button"
                type="button"
                underline="hover"
                title={dicaClique}
                onClick={() => aoClicar(item)}
                sx={{
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textAlign: 'left',
                }}
              >
                {item.nome ?? item.ip ?? '—'}
              </Link>
              <Box component="span" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                {numeroBR(item.consultas)}
              </Box>
            </Stack>
            <Box sx={{ height: 3, borderRadius: 2, bgcolor: 'divider', mt: 0.25 }}>
              <Box
                sx={{
                  height: 3,
                  borderRadius: 2,
                  bgcolor: 'primary.main',
                  width: `${(item.consultas / maior) * 100}%`,
                }}
              />
            </Box>
          </Box>
          {acao && item.nome && (
            <Dica title={acao.dica}>
              <IconButton size="small" aria-label={`${acao.dica}: ${item.nome}`} onClick={() => acao.aoClicar(item)}>
                {acao.icone}
              </IconButton>
            </Dica>
          )}
        </Stack>
      ))}
    </Stack>
  );
}

interface RankingProps {
  ranking: RankingPihole | null;
  carregando: boolean;
  onFiltrar: (filtro: FiltroConsultasPihole) => void;
  onRegra: PedirRegra;
}

export function Ranking({ ranking, carregando, onFiltrar, onRegra }: Readonly<RankingProps>) {
  if (!ranking) return carregando ? <Skeleton variant="rounded" height={320} /> : null;
  return (
    <Box sx={grade3}>
      <SectionCard title="Mais consultados" subtitle="Clique no nome para ver no registro">
        <ListaRanking
          itens={ranking.dominios}
          vazio="Nenhuma consulta nas últimas 24 h."
          dicaClique="Ver no registro de consultas"
          aoClicar={(i) => onFiltrar({ dominio: i.nome ?? undefined })}
          acao={{
            dica: 'Bloquear',
            icone: <BlockOutlinedIcon fontSize="small" />,
            aoClicar: (i) => i.nome && onRegra(i.nome, 'BLOQUEADO'),
          }}
        />
      </SectionCard>
      <SectionCard title="Mais bloqueados" subtitle="Se algo parou de funcionar, o culpado costuma estar aqui">
        <ListaRanking
          itens={ranking.bloqueados}
          vazio="Nada bloqueado nas últimas 24 h."
          dicaClique="Ver no registro de consultas"
          aoClicar={(i) => onFiltrar({ dominio: i.nome ?? undefined })}
          acao={{
            dica: 'Permitir',
            icone: <CheckCircleOutlineIcon fontSize="small" />,
            aoClicar: (i) => i.nome && onRegra(i.nome, 'PERMITIDO'),
          }}
        />
      </SectionCard>
      <SectionCard title="Aparelhos que mais consultam" subtitle="Clique para ver as consultas do aparelho">
        <ListaRanking
          itens={ranking.clientes}
          vazio="Nenhum aparelho nas últimas 24 h."
          dicaClique="Ver as consultas deste aparelho"
          aoClicar={(i) => onFiltrar({ cliente: i.ip ?? undefined })}
        />
      </SectionCard>
    </Box>
  );
}
