import { useState } from 'react';
import { Box, Button, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../contexts/ToastContext';
import { cartoesService } from '../../services/cartoes';
import type { Cartao, FaturaEmAberto } from '../../types/cartoes';
import { FaturasDoCartao } from './FaturasDoCartao';
import { CartaoVisual } from './CartaoVisual';
import { FormularioDoCartao } from './FormularioDoCartao';
import { useCartoes } from './useCartoes';
import { mensagemDoErro } from '../../utils/erros';

const GRADE = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
  gap: { xs: 2, md: 2.5 },
};

export function CartoesView() {
  const { cartoes, emAberto, carregando, erro, carregar } = useCartoes();
  const [edicao, setEdicao] = useState<Cartao | 'novo' | null>(null);
  const [aberto, setAberto] = useState<{ cartao: Cartao; mostrada: FaturaEmAberto | null } | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Cartao | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);
  const { notify } = useToast();

  const faturaDe = (c: Cartao) => emAberto?.find((f) => f.cartaoId === c.id) ?? null;

  async function excluir() {
    if (!paraExcluir) return;
    setExcluindo(true);
    setErroExclusao(null);
    try {
      await cartoesService.excluir(paraExcluir.id);
      notify('Cartão excluído.');
      setParaExcluir(null);
      void carregar();
    } catch (e) {
      setErroExclusao(mensagemDoErro(e, 'Não foi possível excluir o cartão.'));
    } finally {
      setExcluindo(false);
    }
  }

  const pedirExclusao = (c: Cartao) => {
    setErroExclusao(null);
    setParaExcluir(c);
  };

  const principal: AcaoPrincipal = { label: 'Novo cartão', icon: <AddIcon />, onClick: () => setEdicao('novo') };

  return (
    <Stack spacing={3}>
      <PageHeader
        principal={principal}
        section="Administração"
        title="Cartões"
        subtitle="Os cartões das compras e o dia em que vence a fatura de cada um (usado na agenda). Clique num cartão para ver as faturas"
      />

      {erro && <AvisoErro mensagem={erro} tentar={() => void carregar()} />}

      {carregando && cartoes.length === 0 && <Carregando />}
      {!carregando && !erro && cartoes.length === 0 && (
        <EmptyState
          message="Nenhum cartão cadastrado."
          action={
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEdicao('novo')}>
              Novo cartão
            </Button>
          }
        />
      )}
      {cartoes.length > 0 && (
        <Box role="list" aria-label="Cartões cadastrados" sx={GRADE}>
          {cartoes.map((c) => (
            <CartaoVisual
              key={c.id}
              cartao={c}
              fatura={emAberto ? faturaDe(c) : undefined}
              onAbrir={() => setAberto({ cartao: c, mostrada: faturaDe(c) })}
              onEditar={() => setEdicao(c)}
              onExcluir={() => pedirExclusao(c)}
            />
          ))}
        </Box>
      )}

      <Modal
        open={edicao !== null}
        onClose={() => setEdicao(null)}
        title={edicao === 'novo' ? 'Novo cartão' : 'Editar cartão'}
      >
        {edicao !== null && (
          <FormularioDoCartao
            key={edicao === 'novo' ? 'novo' : edicao.id}
            cartao={edicao === 'novo' ? null : edicao}
            onFechar={() => setEdicao(null)}
            onSalvo={(mensagem) => {
              setEdicao(null);
              notify(mensagem);
              void carregar();
            }}
          />
        )}
      </Modal>

      <Modal
        open={aberto !== null}
        onClose={() => setAberto(null)}
        title={`Faturas · ${aberto?.cartao.nome ?? ''}`}
        maxWidth="md"
      >
        {aberto && (
          <FaturasDoCartao
            key={aberto.cartao.id}
            cartao={aberto.cartao}
            mostrada={aberto.mostrada}
            onMarcada={() => void carregar()}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(paraExcluir)}
        title="Excluir cartão"
        description={
          <>
            Excluir o cartão <b>{paraExcluir?.nome}</b>?
          </>
        }
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExclusao}
        onConfirm={excluir}
        onClose={() => setParaExcluir(null)}
      />

      <FloatingAction {...principal} />
    </Stack>
  );
}
