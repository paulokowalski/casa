import { useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { ListaPihole } from '../../../types/pihole';
import { relativo } from '../formatos';
import { numeroBR } from './rotulos';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { CartaoDaLinha } from './CartaoDaLinha';
import { NUMERO, TABELA_PIHOLE } from './tabela';
import { NovaLista } from './NovaLista';
import { dominiosNasListasAtivas } from './listasDoPihole';
import { BotaoRemoverLista, ChaveDaLista, DominiosDaLista, EnderecoDaLista, SituacaoDaLista } from './CelulasDasListas';
import { mensagemDoErro } from '../../../utils/erros';

interface ListasProps {
  listas: ListaPihole[];
  carregando: boolean;
  onMudou: () => void;
}

export function Listas({ listas, carregando, onMudou }: Readonly<ListasProps>) {
  const { notify } = useToast();
  const [alterando, setAlterando] = useState<number | null>(null);
  const [remover, setRemover] = useState<ListaPihole | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemover, setErroRemover] = useState<string | null>(null);

  const alternar = (l: ListaPihole) => {
    setAlterando(l.id);
    piholeService
      .alterarLista(l.id, !l.ativa)
      .then(() => {
        notify('Lista alterada. A mudança vale depois de "Atualizar listas".', 'success');
        onMudou();
      })
      .catch((e: unknown) => notify(mensagemDoErro(e), 'error'))
      .finally(() => setAlterando(null));
  };

  const confirmarRemocao = () => {
    if (!remover) return;
    setRemovendo(true);
    setErroRemover(null);
    piholeService
      .removerLista(remover.id)
      .then(() => {
        notify('Lista removida. Atualize as listas para os domínios dela saírem.', 'success');
        setRemover(null);
        onMudou();
      })
      .catch((e: unknown) => setErroRemover(mensagemDoErro(e)))
      .finally(() => setRemovendo(false));
  };

  const chave = (l: ListaPihole) => <ChaveDaLista l={l} alterando={alterando === l.id} onAlternar={alternar} />;
  const botaoRemover = (l: ListaPihole) => <BotaoRemoverLista l={l} onRemover={setRemover} />;

  const colunas: DataColumn<ListaPihole>[] = [
    { id: 'ativa', header: 'Ativa', render: chave },
    { id: 'lista', header: 'Lista', cellSx: { maxWidth: 420 }, render: (l) => <EnderecoDaLista l={l} /> },
    { id: 'dominios', header: 'Domínios', align: 'right', cellSx: NUMERO, render: (l) => <DominiosDaLista l={l} /> },
    { id: 'situacao', header: 'Situação', render: (l) => <SituacaoDaLista l={l} /> },
    { id: 'baixada', header: 'Baixada', cellSx: { whiteSpace: 'nowrap' }, render: (l) => relativo(l.baixadaEm) },
    { id: 'remover', header: '', align: 'right', render: botaoRemover },
  ];
  const totalAtivas = dominiosNasListasAtivas(listas);

  return (
    <SectionCard
      title="Listas de bloqueio"
      subtitle={`Baixadas da internet pelo Pi-hole · ${numeroBR(totalAtivas)} domínios nas listas ativas`}
      padding="flush"
    >
      <NovaLista onAdicionada={onMudou} />
      {carregando && listas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={160} />
        </Box>
      ) : listas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message="Nenhuma lista cadastrada." compact />
        </Box>
      ) : (
        <Box sx={{ mt: 1 }}>
          <DataTable
            ariaLabel="Listas de bloqueio"
            {...TABELA_PIHOLE}
            columns={colunas}
            rows={listas}
            getRowKey={(l) => l.id}
            rowSx={(l) => (l.ativa ? undefined : { opacity: 0.6 })}
            renderMobileRow={(l) => (
              <CartaoDaLinha
                inicio={chave(l)}
                acao={botaoRemover(l)}
                detalhes={
                  <>
                    <SituacaoDaLista l={l} />
                    <Box component="span" sx={NUMERO}>
                      {numeroBR(l.dominios)} domínios
                    </Box>
                    <span>{relativo(l.baixadaEm)}</span>
                  </>
                }
              >
                <EnderecoDaLista l={l} />
              </CartaoDaLinha>
            )}
          />
        </Box>
      )}
      <ConfirmDialog
        open={remover !== null}
        title="Remover a lista?"
        description={remover ? `${remover.endereco} sai do Pi-hole. Os domínios dela saem na próxima atualização.` : ''}
        confirmLabel="Remover"
        destructive
        loading={removendo}
        error={erroRemover}
        onConfirm={confirmarRemocao}
        onClose={() => {
          setRemover(null);
          setErroRemover(null);
        }}
      />
    </SectionCard>
  );
}
