import { useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useExclusaoAdiada } from '../../../hooks/useExclusaoAdiada';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { DominioPihole } from '../../../types/pihole';
import { dataHora } from '../formatos';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { CartaoDaLinha } from './CartaoDaLinha';
import { TABELA_PIHOLE } from './tabela';
import { NovoDominio } from './NovoDominio';
import {
  AcaoDoDominio,
  BotaoRemoverDominio,
  ChaveDoDominio,
  NomeDoDominio,
  NomeEComentario,
} from './CelulasDosDominios';
import { acaoDoDominio, dominiosVisiveis } from './dominiosDoPihole';
import { mensagemDoErro } from '../../../utils/erros';

interface DominiosProps {
  dominios: DominioPihole[];
  carregando: boolean;
  onMudou: () => void;
}

export function Dominios({ dominios, carregando, onMudou }: Readonly<DominiosProps>) {
  const { notify } = useToast();
  const [alterando, setAlterando] = useState<number | null>(null);
  const { ocultos, excluir } = useExclusaoAdiada({
    apagar: (id, config) => piholeService.removerDominio(Number(id), config),
    aoApagar: onMudou,
  });

  const ordenados = dominiosVisiveis(dominios, ocultos);

  const alternar = (d: DominioPihole) => {
    setAlterando(d.id);
    piholeService
      .alterarDominio(d.id, !d.ativo)
      .then(() => onMudou())
      .catch((e: unknown) => notify(mensagemDoErro(e, 'Não foi possível alterar o domínio'), 'error'))
      .finally(() => setAlterando(null));
  };

  const remover = (d: DominioPihole) => excluir(String(d.id), `${d.dominio} deixa de ser ${acaoDoDominio(d.tipo)}.`);

  const chave = (d: DominioPihole) => <ChaveDoDominio d={d} alterando={alterando === d.id} onAlternar={alternar} />;
  const botaoRemover = (d: DominioPihole) => <BotaoRemoverDominio d={d} onRemover={remover} />;

  const colunas: DataColumn<DominioPihole>[] = [
    { id: 'ativo', header: 'Ativo', render: chave },
    { id: 'dominio', header: 'Domínio', cellSx: { maxWidth: 380 }, render: (d) => <NomeEComentario d={d} /> },
    { id: 'acao', header: 'Ação', cellSx: { whiteSpace: 'nowrap' }, render: (d) => <AcaoDoDominio d={d} /> },
    {
      id: 'adicionado',
      header: 'Adicionado',
      cellSx: { whiteSpace: 'nowrap' },
      render: (d) => dataHora(d.adicionadoEm),
    },
    { id: 'remover', header: '', align: 'right', render: botaoRemover },
  ];

  return (
    <SectionCard
      title="Domínios permitidos e bloqueados"
      subtitle="Valem na hora, por cima das listas: permitir libera um site que a lista bloqueia"
      padding="flush"
    >
      <NovoDominio onAdicionado={onMudou} />
      {carregando && dominios.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={160} />
        </Box>
      ) : ordenados.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message="Nenhum domínio cadastrado à mão." compact />
        </Box>
      ) : (
        <Box sx={{ mt: 1 }}>
          <DataTable
            ariaLabel="Domínios permitidos e bloqueados"
            {...TABELA_PIHOLE}
            columns={colunas}
            rows={ordenados}
            getRowKey={(d) => d.id}
            rowSx={(d) => (d.ativo ? undefined : { opacity: 0.6 })}
            renderMobileRow={(d) => (
              <CartaoDaLinha
                inicio={chave(d)}
                detalhes={
                  <>
                    <AcaoDoDominio d={d} />
                    {d.comentario && <span>{d.comentario}</span>}
                  </>
                }
                acao={botaoRemover(d)}
              >
                <NomeDoDominio d={d} />
              </CartaoDaLinha>
            )}
          />
        </Box>
      )}
    </SectionCard>
  );
}
