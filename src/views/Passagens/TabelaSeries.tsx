import { useState } from 'react';
import { Button, Link, Stack, Typography } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';
import type { SeriePreco } from '../../types/passagens';
import { formatDateTimeBR } from '../../utils/format';
import { NOWRAP, TRECHOS_VISIVEIS, brl, chaveSerie, datas, escalas, maisBaratos, rotuloSerie } from './apoio';
import { precoDeAgora, quandoFoiVisto } from './telaDePassagens';

const mediaDoPar = (s: SeriePreco) => (s.media === null ? '—' : brl(s.media));

type AoComprar = (serie: SeriePreco) => void;

function BotaoComprei({ s, onComprei }: Readonly<{ s: SeriePreco; onComprei: AoComprar }>) {
  return (
    <Button size="small" aria-label={`Comprei ${rotuloSerie(s)}`} onClick={() => onComprei(s)}>
      Comprei
    </Button>
  );
}

function LinhaTrechoCelular({ s, onComprei }: Readonly<{ s: SeriePreco; onComprei: AoComprar }>) {
  return (
    <>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {s.origem} → {s.destino}
        </Typography>
        <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>
          {precoDeAgora(s)}
        </Link>
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div">
        {datas(s)} · {s.ultimo.cias} · {escalas(s.ultimo.escalas)}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          {quandoFoiVisto(s)} · menor {brl(s.minimo.preco)} · média {mediaDoPar(s)}
        </Typography>
        <BotaoComprei s={s} onComprei={onComprei} />
      </Stack>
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
  { id: 'datas', header: 'Datas', render: datas },
  {
    id: 'agora',
    header: 'Agora',
    align: 'right',
    cellSx: { fontWeight: 600 },
    render: (s) => (
      <>
        {precoDeAgora(s)}
        <Typography variant="caption" color="text.secondary" component="div" noWrap>
          {quandoFoiVisto(s)}
        </Typography>
      </>
    ),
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
  { id: 'media', header: 'Média', align: 'right', cellSx: NOWRAP, render: mediaDoPar },
  { id: 'maior', header: 'Maior', align: 'right', cellSx: NOWRAP, render: (s) => brl(s.maximo) },
  {
    id: 'companhia',
    header: 'Companhia',
    render: (s) => `${s.ultimo.cias} · ${escalas(s.ultimo.escalas)}`,
  },
  { id: 'buscas', header: 'Buscas', align: 'right' },
];

export function TabelaSeries({ series, onComprei }: Readonly<{ series: SeriePreco[]; onComprei: AoComprar }>) {
  const [todos, setTodos] = useState(false);
  const ordenadas = maisBaratos(series);
  const visiveis = todos ? ordenadas : ordenadas.slice(0, TRECHOS_VISIVEIS);
  return (
    <Stack spacing={1}>
      <DataTable
        key={ordenadas.length}
        ariaLabel="Preços por trecho"
        columns={[
          ...COLUNAS_SERIES,
          {
            id: 'acoes',
            header: '',
            render: (s) => (
              <Stack sx={{ alignItems: 'center' }}>
                <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover">
                  ver
                </Link>
                <BotaoComprei s={s} onComprei={onComprei} />
              </Stack>
            ),
          },
        ]}
        rows={visiveis}
        getRowKey={chaveSerie}
        renderMobileRow={(s) => <LinhaTrechoCelular s={s} onComprei={onComprei} />}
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
