import { useState } from 'react';
import {
  Box,
  Link,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { AparelhoPihole, FiltroConsultasPihole } from '../../../types/pihole';
import { relativo } from '../formatos';
import { numeroBR } from './rotulos';
import { Paginacao } from './Paginacao';
import { usePaginaLocal } from './paginas';

function nomeDoAparelho(a: AparelhoPihole): string {
  return a.enderecos.find((e) => e.nome)?.nome ?? a.enderecos[0]?.ip ?? a.mac ?? '—';
}

function texto(a: AparelhoPihole): string {
  return [nomeDoAparelho(a), a.mac, a.fabricante, ...a.enderecos.map((e) => e.ip)].join(' ').toLowerCase();
}

interface AparelhosProps {
  aparelhos: AparelhoPihole[];
  carregando: boolean;
  onFiltrar: (filtro: FiltroConsultasPihole) => void;
}

export function Aparelhos({ aparelhos, carregando, onFiltrar }: Readonly<AparelhosProps>) {
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const ordenados = [...aparelhos]
    .filter((a) => a.consultas > 0 || a.ultimaConsulta)
    .filter((a) => !termo || texto(a).includes(termo))
    .sort((a, b) => (b.ultimaConsulta ?? '').localeCompare(a.ultimaConsulta ?? ''));
  const paginaAtual = usePaginaLocal(ordenados);
  const visiveis = paginaAtual.visiveis;

  return (
    <SectionCard
      title="Aparelhos da rede"
      subtitle="Todo aparelho que já usou o Pi-hole como DNS, do que consultou por último ao mais antigo"
      padding="flush"
      action={
        <TextField
          size="small"
          label="Procurar"
          placeholder="nome, IP, MAC ou fabricante"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            paginaAtual.setPagina(0);
          }}
          sx={{ width: { xs: '100%', sm: 260 } }}
        />
      }
    >
      {carregando && aparelhos.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={200} />
        </Box>
      ) : visiveis.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message={termo ? 'Nenhum aparelho com esse texto.' : 'Nenhum aparelho visto.'} compact />
        </Box>
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: 3 }}>Aparelho</TableCell>
                <TableCell>Fabricante</TableCell>
                <TableCell>Última consulta</TableCell>
                <TableCell align="right" sx={{ pr: 3 }}>
                  Consultas
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visiveis.map((a) => {
                const ip = a.enderecos[0]?.ip;
                return (
                  <TableRow key={a.id} hover>
                    <TableCell sx={{ pl: 3 }}>
                      {ip ? (
                        <Link
                          component="button"
                          type="button"
                          underline="hover"
                          title="Ver as consultas deste aparelho"
                          onClick={() => onFiltrar({ cliente: ip })}
                          sx={{ textAlign: 'left' }}
                        >
                          {nomeDoAparelho(a)}
                        </Link>
                      ) : (
                        nomeDoAparelho(a)
                      )}
                      <Typography variant="caption" component="div" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        {a.enderecos
                          .map((e) => e.ip)
                          .filter(Boolean)
                          .join(' · ')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box>{a.fabricante || '—'}</Box>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {a.mac}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{relativo(a.ultimaConsulta)}</TableCell>
                    <TableCell align="right" sx={{ pr: 3, fontVariantNumeric: 'tabular-nums' }}>
                      {numeroBR(a.consultas)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}
      <Paginacao total={paginaAtual.total} pagina={paginaAtual.pagina} onPagina={paginaAtual.setPagina} />
    </SectionCard>
  );
}
