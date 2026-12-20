import { useState, type FormEvent } from 'react';
import { Alert, Button, TextField, Typography, Stack } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import type { Conta } from '../../types/contas';
import {
  formInicial,
  indiceDaCompetencia,
  resumoDaConta,
  validarConta,
  type FormConta,
  type MudarCampo,
} from './formConta';
import { CategoriaEPessoa, FimDaRecorrente, ValorEVencimento } from './CamposDaConta';
import { CaixaDoResumo, CamposDaParcelada, EscolhaDoTipo, OpcoesDaConta } from './PartesDaConta';
import { mensagemDoErro } from '../../utils/erros';

interface ContaModalProps {
  open: boolean;
  conta: Conta | null;
  onClose: () => void;
  onSucesso: (mensagem: string) => void;
  onExcluir?: (conta: Conta) => void;
}

const FORM_ID = 'form-conta';

export function ContaModal({ open, conta, onClose, onSucesso, onExcluir }: Readonly<ContaModalProps>) {
  const ctx = useGestaoFinanceira();
  const [f, setF] = useState<FormConta | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Ao abrir (ou trocar a conta aberta), o formulário recomeça com a pessoa e o mês da tela naquele momento.
  const [aberta, setAberta] = useState<{ open: boolean; conta: Conta | null } | null>(null);
  if (aberta?.open !== open || aberta.conta !== conta) {
    setAberta({ open, conta });
    if (open) {
      setErro(null);
      setF(formInicial(conta, ctx.pessoa?.id, ctx.competencia));
    }
  }

  if (!f) return null;
  const mudar: MudarCampo = (campo, valor) => setF((atual) => (atual ? { ...atual, [campo]: valor } : atual));
  const resumo = resumoDaConta(f);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!f) return;
    setErro(null);
    const validada = validarConta(f);
    if ('erro' in validada) return setErro(validada.erro);
    setSalvando(true);
    try {
      await ctx.salvarConta(validada.dados, conta?.id);
      onSucesso(conta ? 'Conta atualizada.' : 'Conta cadastrada.');
      onClose();
    } catch (error) {
      setErro(mensagemDoErro(error, 'Erro ao salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={conta ? 'Editar conta' : 'Nova conta'}
      maxWidth="sm"
      actions={
        <>
          {conta && onExcluir && (
            <Button color="error" onClick={() => onExcluir(conta)} disabled={salvando} sx={{ mr: 'auto' }}>
              Excluir
            </Button>
          )}
          <AcoesDoDialogo onCancelar={onClose} type="submit" form={FORM_ID} ocupado={salvando}>
            Salvar conta
          </AcoesDoDialogo>
        </>
      }
    >
      <Stack component="form" id={FORM_ID} onSubmit={handleSubmit} spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Gastos que não passam pelo cartão de crédito.
        </Typography>

        <EscolhaDoTipo tipo={f.tipo} mudar={mudar} />

        <TextField
          label="Descrição"
          value={f.descricao}
          onChange={(e) => mudar('descricao', e.target.value)}
          required
          fullWidth
          slotProps={{ htmlInput: { maxLength: 120 } }}
        />

        <CategoriaEPessoa form={f} mudar={mudar} categorias={ctx.categorias} pessoas={ctx.pessoas} />

        <ValorEVencimento form={f} mudar={mudar} />

        {f.tipo === 'PARCELADA' && <CamposDaParcelada form={f} mudar={mudar} />}

        {f.tipo === 'RECORRENTE' && <FimDaRecorrente form={f} mudar={mudar} />}

        <OpcoesDaConta form={f} mudar={mudar} />

        {resumo && <CaixaDoResumo resumo={resumo} />}

        {conta && (
          <Typography variant="caption" color="text.secondary">
            As mudanças valem a partir de {rotuloMesLongo(indiceDaCompetencia(ctx.competencia)).toLowerCase()}. Meses já
            pagos não mudam.
          </Typography>
        )}

        {erro && (
          <Alert severity="error" role="alert">
            {erro}
          </Alert>
        )}
      </Stack>
    </Modal>
  );
}
