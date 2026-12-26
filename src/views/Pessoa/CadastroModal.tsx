import { useEffect, useState, type FormEvent } from 'react';
import { FormControlLabel, InputAdornment, MenuItem, Switch, TextField, Typography, Stack } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { usePessoa, type Pessoa } from '../../contexts/PessoaContext';
import { useUsuario } from '../../contexts/AuthContext';
import type { Papel } from '../../types/auth';
import { maskCurrencyInput, parseCurrency, toCurrencyInput } from '../../utils/format';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { mensagemDoErro } from '../../utils/erros';
import { SENHA_MINIMA } from '../../components/Layout/trocaDeSenha';
import { chavesDe, ehChaveDe } from '../../utils/chaves';

interface CadastroModalProps {
  open: boolean;
  pessoa: Pessoa | null;
  onClose: () => void;
  onSuccess: (mensagem: string) => void;
}

const FORM_ID = 'form-pessoa';
const PERFIS: Record<Papel, string> = { USUARIO: 'Usuário', ADMIN: 'Administrador' };

export function CadastroModal({ open, pessoa, onClose, onSuccess }: Readonly<CadastroModalProps>) {
  const { criarPessoa, editarPessoa } = usePessoa();
  const { id: usuarioId } = useUsuario();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [papel, setPapel] = useState<Papel>('USUARIO');
  const [ativo, setAtivo] = useState(true);
  const [renda, setRenda] = useState('');
  const [orcamentoCartao, setOrcamentoCartao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const ehVoceMesmo = pessoa?.id === usuarioId;

  useEffect(() => {
    if (!open) return;
    setNome(pessoa?.nome ?? '');
    setEmail(pessoa?.email ?? '');
    setSenha('');
    setPapel(pessoa?.papel ?? 'USUARIO');
    setAtivo(pessoa?.ativo ?? true);
    setRenda(pessoa?.renda ? toCurrencyInput(pessoa.renda) : '');
    setOrcamentoCartao(pessoa?.orcamentoCartao ? toCurrencyInput(pessoa.orcamentoCartao) : '');
    setErro(null);
  }, [open, pessoa]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (senha && senha.length < SENHA_MINIMA) {
      setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const dados = {
        nome: nome.trim(),
        email: email.trim(),
        senha: senha || undefined,
        papel,
        ativo,
        renda: Math.max(parseCurrency(renda), 0),
        orcamentoCartao: Math.max(parseCurrency(orcamentoCartao), 0),
      };
      if (pessoa) await editarPessoa(pessoa.id, dados);
      else await criarPessoa(dados);
      onSuccess(pessoa ? 'Pessoa atualizada.' : 'Pessoa cadastrada.');
      onClose();
    } catch (error) {
      setErro(mensagemDoErro(error, 'Erro ao salvar.'));
    } finally {
      setSalvando(false);
    }
  }

  const ajudaSenha = pessoa?.temAcesso
    ? 'Deixe em branco para manter a senha atual.'
    : 'Sem senha, a pessoa aparece nas compras mas não consegue entrar.';

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={pessoa ? 'Editar pessoa' : 'Nova pessoa'}
      maxWidth="xs"
      actions={
        <AcoesDoDialogo onCancelar={onClose} type="submit" form={FORM_ID} ocupado={salvando}>
          Salvar
        </AcoesDoDialogo>
      }
    >
      <Stack component="form" id={FORM_ID} onSubmit={handleSubmit} spacing={2} sx={{ pt: 1 }}>
        <TextField
          id="pessoa-nome"
          label="Nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          helperText="É o nome que aparece nas compras e nos filtros; mudar aqui muda em todo lugar."
          required
          fullWidth
          autoFocus
        />
        <TextField
          id="pessoa-email"
          label="E-mail (login)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          fullWidth
        />
        {ehVoceMesmo ? (
          <Typography variant="body2" color="text.secondary">
            Para mudar a sua senha, toque nas suas iniciais, no topo, e em Trocar minha senha.
          </Typography>
        ) : (
          <TextField
            id="pessoa-senha"
            label={pessoa?.temAcesso ? 'Nova senha' : 'Senha'}
            type="password"
            autoComplete="new-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            helperText={ajudaSenha}
            fullWidth
          />
        )}
        <TextField
          id="pessoa-renda"
          label="Renda líquida mensal"
          value={renda}
          placeholder="Não informada"
          onChange={(e) => setRenda(maskCurrencyInput(e.target.value.replace('-', '')))}
          helperText="Base da renda na Gestão financeira; lá dá para mudar o valor de um mês."
          slotProps={{
            htmlInput: { inputMode: 'decimal' },
            input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
          }}
          fullWidth
        />
        <TextField
          id="pessoa-orcamento-cartao"
          label="Orçamento mensal do cartão"
          value={orcamentoCartao}
          placeholder="Não informado"
          onChange={(e) => setOrcamentoCartao(maskCurrencyInput(e.target.value.replace('-', '')))}
          helperText="Base do orçamento na Gestão de Cartão; lá dá para mudar o valor de um mês."
          slotProps={{
            htmlInput: { inputMode: 'decimal' },
            input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
          }}
          fullWidth
        />
        <TextField
          id="pessoa-papel"
          select
          label="Perfil"
          value={papel}
          onChange={(e) => {
            const novo = e.target.value;
            if (ehChaveDe(PERFIS, novo)) setPapel(novo);
          }}
          disabled={ehVoceMesmo}
          helperText={
            ehVoceMesmo
              ? 'Você não pode mudar o seu próprio perfil.'
              : papel === 'ADMIN'
                ? 'Vê os dados de todos e gerencia pessoas.'
                : 'Vê só os próprios dados.'
          }
          fullWidth
        >
          {chavesDe(PERFIS).map((perfil) => (
            <MenuItem key={perfil} value={perfil}>
              {PERFIS[perfil]}
            </MenuItem>
          ))}
        </TextField>
        {pessoa && (
          <FormControlLabel
            control={
              <Switch
                id="pessoa-ativo"
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
                disabled={ehVoceMesmo}
              />
            }
            label={ativo ? 'Acesso ativo' : 'Acesso bloqueado'}
          />
        )}
        {erro && (
          <Typography color="error" variant="body2" role="alert">
            {erro}
          </Typography>
        )}
      </Stack>
    </Modal>
  );
}
