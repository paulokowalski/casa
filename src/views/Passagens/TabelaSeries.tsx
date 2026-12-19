import { useState } from 'react';
import { Button, Link, Stack, Typography } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import type { SeriePreco } from '../../types/passagens';
import { formatDateTimeBR } from '../../utils/format';
import { NOWRAP, TRECHOS_VISIVEIS, brl, chaveSerie, datas, escalas, maisBaratos } from './apoio';

function LinhaTrechoCelular({ s }: Readonly<{ s: SeriePreco }>) {
  return (
    <>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {s.origem} → {s.destino}
        </Typography>
        <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>
          {brl(s.ultimo.preco)}
        </Link>
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div">
        {datas(s)} · {s.ultimo.cias} · {escalas(s.ultimo.escalas)}
      </Typography>
      <Typography variant="caption" color="text.secondary" component="div">
        menor {brl(s.minimo.preco)} · média {brl(s.media)}
      </Typography>
    </>
  );
}

const COLUNAS_SERIES: DataColumn<SeriePreco>[] = [
  {
    id: 'trecho',
    header: 'Trecho',
    cellSx: { ...NOWRAP, fontWeight: 500 },
    render: (s) => `${s.origem} → ${s.destino}`,
  },
  { id: 'datas', header: 'Datas', cellSx: NOWRAP, render: datas },
  {
    id: 'agora',
    header: 'Agora',
    align: 'right',
    cellSx: { ...NOWRAP, fontWeight: 600 },
    render: (s) => brl(s.ultimo.preco),
  },
  {
    id: 'menor',
    header: 'Menor',
    align: 'right',
    cellSx: NOWRAP,
    render: (s) => (
      <Dica title={`em ${formatDateTimeBR(s.minimo.em)} (${s.minimo.cias})`}>
        <span>{brl(s.minimo.preco)}</span>
      </Dica>
    ),
  },
  { id: 'media', header: 'Média', align: 'right', cellSx: NOWRAP, render: (s) => brl(s.media) },
  { id: 'maior', header: 'Maior', align: 'right', cellSx: NOWRAP, render: (s) => brl(s.maximo) },
  {
    id: 'companhia',
    header: 'Companhia',
    cellSx: NOWRAP,
    render: (s) => `${s.ultimo.cias} · ${escalas(s.ultimo.escalas)}`,
  },
  { id: 'buscas', header: 'Buscas', align: 'right' },
  {
    id: 'ver',
    header: '',
    render: (s) => (
      <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover">
        ver
      </Link>
    ),
  },
];

export function TabelaSeries({ series }: Readonly<{ series: SeriePreco[] }>) {
  const [todos, setTodos] = useState(false);
  const ordenadas = maisBaratos(series);
  const visiveis = todos ? ordenadas : ordenadas.slice(0, TRECHOS_VISIVEIS);
  return (
    <Stack spacing={1}>
      <DataTable
        key={ordenadas.length}
        ariaLabel="Preços por trecho"
        columns={COLUNAS_SERIES}
        rows={visiveis}
        getRowKey={chaveSerie}
        renderMobileRow={(s) => <LinhaTrechoCelular s={s} />}
        dense
        rowsPerPageOptions={[]}
        defaultRowsPerPage={Math.max(ordenadas.length, 1)}
      />
      {ordenadas.length > TRECHOS_VISIVEIS && (
        <Button size="small" onClick={() => setTodos((v) => !v)} sx={{ alignSelf: 'flex-start' }}>
          {todos ? `Mostrar só os ${TRECHOS_VISIVEIS} mais baratos` : `Ver todos os ${ordenadas.length} trechos`}
        </Button>
      )}
    </Stack>
  );
}
