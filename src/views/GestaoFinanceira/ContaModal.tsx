import { useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Stack,
} from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Grade } from '../../components/ui/Grade';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { rotuloMesLongo } from '../../lib/financas/parcelas';
import type { Conta } from '../../types/contas';
import { maskCurrencyInput } from '../../utils/format';
import {
  formInicial,
  indiceDaCompetencia,
  resumoDaConta,
  validarConta,
  type FormConta,
  type MudarCampo,
} from './formConta';
import { CaixaDoResumo, CamposDaParcelada, EscolhaDoTipo, OpcoesDaConta } from './PartesDaConta';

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
      setErro(error instanceof Error ? error.message : 'Erro ao salvar.');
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

        <Grade colunas={{ xs: 1, sm: 2 }} sx={{ gap: 2 }}>
          <FormControl fullWidth>
            <InputLabel id="conta-categoria">Categoria</InputLabel>
            <Select
              labelId="conta-categoria"
              label="Categoria"
              value={f.categoriaId}
              onChange={(e) => mudar('categoriaId', String(e.target.value))}
            >
              <MenuItem value="">
                <em>Sem categoria</em>
              </MenuItem>
              {ctx.categorias.map((c) => (
                <MenuItem key={c.codigo} value={c.codigo}>
                  {c.descricao}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel id="conta-pessoa">Pessoa</InputLabel>
            <Select
              labelId="conta-pessoa"
              label="Pessoa"
              value={f.pessoaId}
              onChange={(e) => mudar('pessoaId', String(e.target.value))}
            >
              {ctx.pessoas.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>
                  {p.nome}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grade>

        <Grade colunas={{ xs: 2, sm: 3 }} sx={{ gap: 2 }}>
          <TextField
            label={f.tipo === 'PARCELADA' ? 'Valor da parcela' : 'Valor'}
            value={f.valor}
            onChange={(e) => mudar('valor', maskCurrencyInput(e.target.value.replace('-', '')))}
            slotProps={{
              input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
              htmlInput: { inputMode: 'decimal' },
            }}
            required
          />
          <TextField
            label="Dia do vencimento"
            type="number"
            value={f.dia}
            onChange={(e) => mudar('dia', e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: 31 } }}
            required
          />
          <TextField
            label={f.tipo === 'UNICA' ? 'Mês' : 'Primeiro mês'}
            type="month"
            value={f.inicio}
            onChange={(e) => mudar('inicio', e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            required
            sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
          />
        </Grade>

        {f.tipo === 'PARCELADA' && <CamposDaParcelada form={f} mudar={mudar} />}

        {f.tipo === 'RECORRENTE' && (
          <TextField
            label="Último mês (opcional)"
            type="month"
            value={f.fim}
            onChange={(e) => mudar('fim', e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            helperText="Deixe vazio se não tem data para acabar."
          />
        )}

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
