import { useState, type FormEvent } from 'react';
import { Alert, Checkbox, FormControlLabel, Stack, TextField } from '@mui/material';
import { useAuth, useUsuario } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { mensagemDoErro } from '../../utils/erros';
import { AcoesDoDialogo } from '../ui/AcoesDoDialogo';
import { Modal } from '../ui/Modal';
import { SENHA_MINIMA, errosDaTroca, trocaCompleta, type FormTroca } from './trocaDeSenha';

const FORM_ID = 'form-trocar-senha';
const VAZIO: FormTroca = { atual: '', nova: '', repetida: '' };

export function TrocarSenha({ onClose }: Readonly<{ onClose: () => void }>) {
  const { trocarSenha } = useAuth();
  const { email } = useUsuario();
  const { notify } = useToast();
  const [form, setForm] = useState(VAZIO);
  const [mostrar, setMostrar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const erros = errosDaTroca(form);
  const completa = trocaCompleta(form);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!completa || salvando) return;
    setSalvando(true);
    setErro(null);
    trocarSenha(form.atual, form.nova)
      .then(() => {
        notify('Senha trocada. Os outros aparelhos vão precisar entrar de novo.');
        onClose();
      })
      .catch((falha: unknown) => setErro(mensagemDoErro(falha)))
      .finally(() => setSalvando(false));
  };

  const campo = (nome: keyof FormTroca, label: string, autoComplete: string, ajuda?: string) => (
    <TextField
      id={`senha-${nome}`}
      label={label}
      type={mostrar ? 'text' : 'password'}
      autoComplete={autoComplete}
      autoFocus={nome === 'atual'}
      value={form[nome]}
      onChange={(e) => setForm((f) => ({ ...f, [nome]: e.target.value }))}
      error={!!erros[nome]}
      helperText={erros[nome] ?? ajuda}
      fullWidth
    />
  );

  return (
    <Modal
      open
      onClose={salvando ? () => undefined : onClose}
      title="Trocar minha senha"
      maxWidth="xs"
      actions={
        <AcoesDoDialogo onCancelar={onClose} type="submit" form={FORM_ID} disabled={!completa} ocupado={salvando}>
          Trocar senha
        </AcoesDoDialogo>
      }
    >
      <Stack component="form" id={FORM_ID} noValidate onSubmit={enviar} spacing={2} sx={{ pt: 1 }}>
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        {campo('atual', 'Senha atual', 'current-password')}
        {campo('nova', 'Nova senha', 'new-password', `Pelo menos ${SENHA_MINIMA} caracteres`)}
        {campo('repetida', 'Repita a nova senha', 'new-password')}
        <FormControlLabel
          control={<Checkbox checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} />}
          label="Mostrar as senhas"
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
