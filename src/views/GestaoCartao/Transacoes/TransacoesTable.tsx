import { useMemo, useState, type MouseEvent } from 'react';
import { Typography } from '@mui/material';
import { comprasDeOutrosMeses } from '../../../lib/financas/outrosMeses';
import { lerCancelamento, ordenarPorDataCompra, type MesRef } from '../../../lib/financas/parcelas';
import {
  filtrarTransacoes,
  quantidadeDeLancamentos,
  restanteDaParcela,
  textoSemTransacoes,
  totalDasParcelas,
  type AcaoTransacao,
  type FiltroRapido,
} from '../../../lib/financas/transacoes';
import { tones } from '../../../styles/tokens';
import type { CompraRegistro, Parcela } from '../../../types/financas';
import { capitalize, formatCurrency } from '../../../utils/format';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { Forte } from '../../../components/ui/Forte';
import { SectionCard } from '../../../components/ui/SectionCard';
import { BotoesDaTransacao, MenuDaTransacao } from './AcoesDaTransacao';
import { ProgressoParcela } from './PecasDaTransacao';
import { OutrosMeses } from './OutrosMeses';
import { FiltrosDasTransacoes } from './FiltrosDasTransacoes';
import {
  CategoriaDaTransacao,
  DescricaoDaTransacao,
  TransacaoNoCelular,
  ValorDaTransacao,
} from './CelulasDasTransacoes';

interface TransacoesTableProps {
  titulo: string;
  parcelas: Parcela[];
  loading?: boolean;
  categoria?: string | null;
  onLimparCategoria?: () => void;
  recorrentes?: Set<string>;
  onAcao: (acao: AcaoTransacao, parcela: Parcela) => void;
  consulta?: string;
  parcelasMes: Parcela[];
  registros: CompraRegistro[];
  onAbrirMes: (ref: MesRef) => void;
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
  parcelasMes,
  registros,
  onAbrirMes,
}: Readonly<TransacoesTableProps>) {
  const [busca, setBusca] = useState('');
  const [rapidos, setRapidos] = useState<FiltroRapido[]>([]);
  const [menu, setMenu] = useState<{ anchor: HTMLElement; parcela: Parcela } | null>(null);

  const linhas = useMemo(
    () => ordenarPorDataCompra(filtrarTransacoes(parcelas, { busca, rapidos, categoria })),
    [parcelas, busca, rapidos, categoria],
  );

  const deOutrosMeses = useMemo(
    () => (loading ? [] : comprasDeOutrosMeses(registros, parcelasMes, busca)),
    [loading, registros, parcelasMes, busca],
  );
  const abrirMes = (ref: MesRef) => {
    setRapidos([]);
    onAbrirMes(ref);
  };

  const total = totalDasParcelas(linhas);
  const ehRecorrente = (p: Parcela) => Boolean(recorrentes?.has(p.nomeCompra.toUpperCase()));
  const abrirMenu = (e: MouseEvent<HTMLElement>, parcela: Parcela) => setMenu({ anchor: e.currentTarget, parcela });

  const columns: DataColumn<Parcela>[] = [
    {
      id: 'descricao',
      header: 'Descrição',
      render: (p) => <DescricaoDaTransacao p={p} recorrente={ehRecorrente(p)} onAcao={onAcao} />,
    },
    { id: 'categoria', header: 'Categoria', render: (p) => <CategoriaDaTransacao p={p} /> },
    { id: 'cartao', header: 'Cartão', render: (p) => capitalize(p.nomeCartao) },
    { id: 'pessoa', header: 'Pessoa', render: (p) => capitalize(p.nomePessoa) },
    { id: 'parcela', header: 'Parcela', render: (p) => <ProgressoParcela p={p} /> },
    { id: 'valor', header: 'Valor', align: 'right', render: (p) => <ValorDaTransacao p={p} /> },
    {
      id: 'restante',
      header: 'Restante',
      align: 'right',
      render: (p) => <Typography color="text.secondary">{restanteDaParcela(p)}</Typography>,
    },
    { id: 'acoes', header: '', align: 'right', width: 176, render: (p) => <BotoesDaTransacao p={p} onAcao={onAcao} /> },
  ];

  return (
    <>
      <SectionCard
        title={titulo}
        subtitle={quantidadeDeLancamentos(parcelas.length)}
        padding="flush"
        action={
          <FiltrosDasTransacoes
            busca={busca}
            onBusca={setBusca}
            rapidos={rapidos}
            onRapidos={setRapidos}
            categoria={categoria}
            onLimparCategoria={onLimparCategoria}
          />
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
          emptyMessage={textoSemTransacoes(parcelas.length)}
          rowSx={(p) => (lerCancelamento(p.nomeCompra) ? { bgcolor: tones.error.bg } : undefined)}
          footer={
            <>
              Total: <Forte>{formatCurrency(total)}</Forte>
            </>
          }
          renderMobileRow={(p) => (
            <TransacaoNoCelular p={p} recorrente={ehRecorrente(p)} onAcao={onAcao} onAbrirMenu={abrirMenu} />
          )}
        />

        <MenuDaTransacao aberto={menu} onFechar={() => setMenu(null)} onAcao={onAcao} />
      </SectionCard>
      {deOutrosMeses.length > 0 && <OutrosMeses compras={deOutrosMeses} onAbrirMes={abrirMes} />}
    </>
  );
}
