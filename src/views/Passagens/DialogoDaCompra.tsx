import { useState } from 'react';
import { Alert, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Grade } from '../../components/ui/Grade';
import { Modal } from '../../components/ui/Modal';
import { passagensService } from '../../services/passagens';
import type { CompraPassagem, RotaPassagem } from '../../types/passagens';
import { mensagemDoErro } from '../../utils/erros';
import { CampoDeDataOuHora } from '../Agenda/CampoDeDataOuHora';
import {
  avisoDaGravacao,
  compraCompleta,
  errosDaCompra,
  paraCompraInput,
  type AvisoDaGravacao,
  type FormCompra,
} from './compraDePassagem';

export type AlvoDaCompra = { rota: RotaPassagem; dados: FormCompra } | { compra: CompraPassagem; dados: FormCompra };

interface DialogoDaCompraProps {
  open: boolean;
  alvo: AlvoDaCompra;
  onClose: () => void;
  onGravada: (...aviso: AvisoDaGravacao) => void;
}

type CampoDeData = 'ida' | 'volta';

export function DialogoDaCompra({ open, alvo, onClose, onGravada }: Readonly<DialogoDaCompraProps>) {
  const [form, setForm] = useState(alvo.dados);
  const [naAgenda, setNaAgenda] = useState(true);
  const [incompletas, setIncompletas] = useState<Record<CampoDeData, boolean>>({ ida: false, volta: false });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const nova = 'rota' in alvo;
  const erros = errosDaCompra(form);
  const invalido = Object.keys(erros).length > 0 || !compraCompleta(form) || incompletas.ida || incompletas.volta;
  const mudar = (campo: keyof FormCompra, valor: string) => setForm((atual) => ({ ...atual, [campo]: valor }));
  const deData = (campo: CampoDeData) => ({
    type: 'date' as const,
    value: form[campo],
    incompleto: incompletas[campo],
    aoMudar: (valor: string) => mudar(campo, valor),
    aoConferir: (incompleto: boolean) => setIncompletas((atuais) => ({ ...atuais, [campo]: incompleto })),
  });

  const salvar = () => {
    if (invalido) return;
    setSalvando(true);
    setErro(null);
    const compra = paraCompraInput(form);
    const pedido = nova
      ? passagensService.registrarCompra({ rotaId: alvo.rota.id, naAgenda, compra })
      : passagensService.atualizarCompra(alvo.compra.id, compra);
    pedido
      .then((gravada) => {
        onGravada(...avisoDaGravacao(nova ? 'nova' : 'edicao', gravada));
        onClose();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setSalvando(false));
  };

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={nova ? 'Comprei' : 'Editar compra'}
      actions={
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={invalido} ocupado={salvando}>
          {nova ? 'Registrar compra' : 'Salvar'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2.5}>
        <Typography variant="body2" color="text.secondary">
          {nova ? (
            <>
              A rota <b>{alvo.rota.nome}</b> fica pausada: o robô para de buscar.
            </>
          ) : (
            <>
              Rota <b>{alvo.compra.rota}</b>
              {alvo.compra.naMinhaAgenda && '. Mudar o trecho ou as datas muda também o compromisso na sua Agenda.'}
            </>
          )}
        </Typography>
        <TextField
          label="Valor pago (R$)"
          value={form.valor}
          onChange={(e) => mudar('valor', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          error={!!erros.valor}
          helperText={erros.valor ?? 'Total da compra'}
          required
          autoFocus
        />
        <Grade colunas={{ xs: 2, sm: 2 }} sx={{ gap: 2 }}>
          <TextField
            label="Origem"
            value={form.origem}
            onChange={(e) => mudar('origem', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 3 } }}
            helperText="Código de 3 letras"
            required
          />
          <TextField
            label="Destino"
            value={form.destino}
            onChange={(e) => mudar('destino', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 3 } }}
            error={!!erros.destino}
            helperText={erros.destino ?? 'Código de 3 letras'}
            required
          />
          <CampoDeDataOuHora {...deData('ida')} label="Ida" avisoDeIncompleto="Complete a data" required />
          <CampoDeDataOuHora
            {...deData('volta')}
            label="Volta"
            min={form.ida || undefined}
            avisoDeIncompleto="Complete ou apague"
            error={!!erros.volta}
            helperText={erros.volta ?? 'Vazia = só ida'}
          />
        </Grade>
        <TextField
          label="Companhia"
          value={form.companhia}
          onChange={(e) => mudar('companhia', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
        {nova && (
          <FormControlLabel
            control={<Checkbox checked={naAgenda} onChange={(e) => setNaAgenda(e.target.checked)} />}
            label="Pôr na minha Agenda"
          />
        )}
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
