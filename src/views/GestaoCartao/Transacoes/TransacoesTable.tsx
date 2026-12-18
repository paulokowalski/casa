import { useMemo, useState, type MouseEvent } from 'react';
import { Box, Chip, IconButton, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
import { lerCancelamento, nomeSemMarcacao, ordenarPorDataCompra } from '../../../lib/financas/parcelas';
import {
  alternarFiltro,
  detalheNoCelular,
  filtrarTransacoes,
  quantidadeDeLancamentos,
  totalDasParcelas,
  type AcaoTransacao,
  type FiltroRapido,
} from '../../../lib/financas/transacoes';
import { tones } from '../../../styles/tokens';
import type { Parcela } from '../../../types/financas';
import { capitalize, formatCurrency, formatDateBR } from '../../../utils/format';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { Forte } from '../../../components/ui/Forte';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { BotoesDaTransacao, MenuDaTransacao } from './AcoesDaTransacao';
import { NomeCompra, ProgressoParcela, Selos } from './PecasDaTransacao';

interface TransacoesTableProps {
  titulo: string;
  parcelas: Parcela[];
  loading?: boolean;
  categoria?: string | null;
  onLimparCategoria?: () => void;
  recorrentes?: Set<string>;
  onAcao: (acao: AcaoTransacao, parcela: Parcela) => void;
  consulta?: string;
}

export function TransacoesTable({
  titulo,
  parcelas,
  loading,
  categoria,
  onLimparCategoria,
  recorrentes,
  onAcao,
  consulta = '',
}: Readonly<TransacoesTableProps>) {
  const [busca, setBusca] = useState('');
  const [rapidos, setRapidos] = useState<FiltroRapido[]>([]);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; parcela: Parcela } | null>(null);

  const linhas = useMemo(
    () => ordenarPorDataCompra(filtrarTransacoes(parcelas, { busca, rapidos, categoria })),
    [parcelas, busca, rapidos, categoria],
  );

  const total = totalDasParcelas(linhas);
  const ehRecorrente = (p: Parcela) => Boolean(recorrentes?.has(p.nomeCompra.toUpperCase()));
  const abrirMenu = (e: MouseEvent<HTMLElement>, parcela: Parcela) => setMenu({ anchor: e.currentTarget, parcela });

  const columns: DataColumn<Parcela>[] = [
    {
      id: 'descricao',
      header: 'Descrição',
      render: (p) => (
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <NomeCompra
              p={p}
              onAbrir={(x) => onAcao('parcelas', x)}
              sx={{ fontWeight: 500, color: lerCancelamento(p.nomeCompra) ? 'text.secondary' : 'text.primary' }}
            />
            <Selos p={p} recorrente={ehRecorrente(p)} />
          </Stack>
          <Typography variant="caption">Compra em {formatDateBR(p.dataCompra)}</Typography>
        </Box>
      ),
    },
    {
      id: 'categoria',
      header: 'Categoria',
      render: (p) =>
        p.categoria ? (
          <StatusPill tone="neutral">{capitalize(p.categoria)}</StatusPill>
        ) : (
          <Typography color="text.secondary">—</Typography>
        ),
    },
    { id: 'cartao', header: 'Cartão', render: (p) => capitalize(p.nomeCartao) },
    { id: 'pessoa', header: 'Pessoa', render: (p) => capitalize(p.nomePessoa) },
    { id: 'parcela', header: 'Parcela', render: (p) => <ProgressoParcela p={p} /> },
    {
      id: 'valor',
      header: 'Valor',
      align: 'right',
      render: (p) => (
        <Typography sx={{ fontWeight: 600, color: p.valorParcela < 0 ? tones.success.fg : 'text.primary' }}>
          {formatCurrency(p.valorParcela)}
        </Typography>
      ),
    },
    {
      id: 'restante',
      header: 'Restante',
      align: 'right',
      render: (p) => (
        <Typography color="text.secondary">
          {p.numeroTotalParcela > 1 ? formatCurrency(p.valorFaltante) : '—'}
        </Typography>
      ),
    },
    { id: 'acoes', header: '', align: 'right', width: 176, render: (p) => <BotoesDaTransacao p={p} onAcao={onAcao} /> },
  ];

  const chip = (f: FiltroRapido, label: string) => {
    const ativo = rapidos.includes(f);
    return (
      <Chip
        label={label}
        onClick={() => setRapidos((atuais) => alternarFiltro(atuais, f))}
        color={ativo ? 'primary' : 'default'}
        variant={ativo ? 'filled' : 'outlined'}
        aria-pressed={ativo}
      />
    );
  };

  return (
    <SectionCard
      title={titulo}
      subtitle={quantidadeDeLancamentos(parcelas.length)}
      padding="flush"
      action={
        <Stack
          direction="row"
          spacing={1}
          sx={{ flexWrap: 'wrap', alignItems: 'center', width: { xs: '100%', md: 'auto' } }}
        >
          <TextField
            size="small"
            placeholder="Buscar transação"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': 'Buscar transação' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ flex: { xs: '1 1 100%', md: '0 0 220px' } }}
          />
          {categoria && <Chip label={capitalize(categoria)} onDelete={onLimparCategoria} color="primary" />}
          {chip('parceladas', 'Parceladas')}
          {chip('ultima', 'Última parcela')}
          {chip('canceladas', 'Canceladas')}
          {chip('estornos', 'Estornos')}
        </Stack>
      }
    >
      <DataTable
        ariaLabel={titulo}
        voltarAoInicio={`${consulta}|${titulo}|${busca}|${rapidos.join()}|${categoria ?? ''}`}
        columns={columns}
        rows={linhas}
        getRowKey={(p) => `${p.id}-${p.numeroParcela}`}
        loading={loading}
        minWidth={960}
        emptyMessage={parcelas.length === 0 ? 'Nenhuma transação no período.' : 'Nenhuma transação com esses filtros.'}
        rowSx={(p) => (lerCancelamento(p.nomeCompra) ? { bgcolor: tones.error.bg } : undefined)}
        footer={
          <>
            Total: <Forte>{formatCurrency(total)}</Forte>
          </>
        }
        renderMobileRow={(p) => (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <NomeCompra p={p} onAbrir={(x) => onAcao('parcelas', x)} sx={{ fontWeight: 600 }} />
                <Selos p={p} recorrente={ehRecorrente(p)} />
              </Stack>
              <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>
                {detalheNoCelular(p)}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Typography sx={{ fontWeight: 600, color: p.valorParcela < 0 ? tones.success.fg : 'text.primary' }}>
                {formatCurrency(p.valorParcela)}
              </Typography>
              {p.numeroTotalParcela > 1 && p.valorFaltante > 0 && (
                <Typography variant="caption">resta {formatCurrency(p.valorFaltante, true)}</Typography>
              )}
            </Box>
            <IconButton
              aria-label={`Ações de ${nomeSemMarcacao(p.nomeCompra)}`}
              onClick={(e) => abrirMenu(e, p)}
              edge="end"
            >
              <MoreVertIcon />
            </IconButton>
          </Stack>
        )}
      />

      <MenuDaTransacao aberto={menu} onFechar={() => setMenu(null)} onAcao={onAcao} />
    </SectionCard>
  );
}
