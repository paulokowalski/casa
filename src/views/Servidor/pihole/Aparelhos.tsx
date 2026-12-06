import { useState } from 'react';
import { Box, Link, Skeleton, TextField, Typography } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import type { AparelhoPihole, FiltroConsultasPihole } from '../../../types/pihole';
import { relativo } from '../formatos';
import { numeroBR } from './rotulos';
import { CartaoDaLinha } from './CartaoDaLinha';
import { NUMERO, TABELA_PIHOLE } from './tabela';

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

function NomeDoAparelho({ a, onFiltrar }: Readonly<{ a: AparelhoPihole; onFiltrar: AparelhosProps['onFiltrar'] }>) {
  const ip = a.enderecos[0]?.ip;
  return (
    <>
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
    </>
  );
}

export function Aparelhos({ aparelhos, carregando, onFiltrar }: Readonly<AparelhosProps>) {
  const [busca, setBusca] = useState('');
  const termo = busca.trim().toLowerCase();
  const ordenados = [...aparelhos]
    .filter((a) => a.consultas > 0 || a.ultimaConsulta)
    .filter((a) => !termo || texto(a).includes(termo))
    .sort((a, b) => (b.ultimaConsulta ?? '').localeCompare(a.ultimaConsulta ?? ''));

  const colunas: DataColumn<AparelhoPihole>[] = [
    { id: 'aparelho', header: 'Aparelho', render: (a) => <NomeDoAparelho a={a} onFiltrar={onFiltrar} /> },
    {
      id: 'fabricante',
      header: 'Fabricante',
      render: (a) => (
        <>
          <Box>{a.fabricante || '—'}</Box>
          <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
            {a.mac}
          </Typography>
        </>
      ),
    },
    {
      id: 'ultima',
      header: 'Última consulta',
      cellSx: { whiteSpace: 'nowrap' },
      render: (a) => relativo(a.ultimaConsulta),
    },
    { id: 'consultas', header: 'Consultas', align: 'right', cellSx: NUMERO, render: (a) => numeroBR(a.consultas) },
  ];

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
          onChange={(e) => setBusca(e.target.value)}
          sx={{ width: { xs: '100%', sm: 260 } }}
        />
      }
    >
      {carregando && aparelhos.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={200} />
        </Box>
      ) : ordenados.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message={termo ? 'Nenhum aparelho com esse texto.' : 'Nenhum aparelho visto.'} compact />
        </Box>
      ) : (
        <DataTable
          ariaLabel="Aparelhos da rede"
          {...TABELA_PIHOLE}
          key={termo}
          columns={colunas}
          rows={ordenados}
          getRowKey={(a) => a.id}
          renderMobileRow={(a) => (
            <CartaoDaLinha
              detalhes={
                <>
                  <span>{a.fabricante || '—'}</span>
                  <span>{relativo(a.ultimaConsulta)}</span>
                  <Box component="span" sx={NUMERO}>
                    {numeroBR(a.consultas)} consultas
                  </Box>
                </>
              }
            >
              <NomeDoAparelho a={a} onFiltrar={onFiltrar} />
            </CartaoDaLinha>
          )}
        />
      )}
    </SectionCard>
  );
}
