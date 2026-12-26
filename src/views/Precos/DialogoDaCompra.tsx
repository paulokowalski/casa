import { useState } from 'react';
import { Alert, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Modal } from '../../components/ui/Modal';
import { diaMes } from '../../lib/avisos/comum';
import { precosService } from '../../services/precos';
import type { CompraPreco, ProdutoMonitorado } from '../../types/precos';
import { mensagemDoErro } from '../../utils/erros';
import { dateToISO } from '../../utils/format';
import { CampoDeDataOuHora } from '../Agenda/CampoDeDataOuHora';
import {
  DIAS_DE_VIGIA,
  avisoDaEdicao,
  avisoDaNova,
  compraCompleta,
  errosDaCompra,
  fimDaVigia,
  paraCompraInput,
  vigiandoAte,
  type FormCompra,
} from './compraDeProduto';

export type AlvoDaCompra =
  { produto: ProdutoMonitorado; dados: FormCompra } | { compra: CompraPreco; dados: FormCompra };

interface DialogoDaCompraProps {
  open: boolean;
  alvo: AlvoDaCompra;
  onClose: () => void;
  onGravada: (aviso: string) => void;
}

export function DialogoDaCompra({ open, alvo, onClose, onGravada }: Readonly<DialogoDaCompraProps>) {
  const [form, setForm] = useState(alvo.dados);
  const [vigiaMarcada, setVigiaMarcada] = useState(false);
  const [dataIncompleta, setDataIncompleta] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const hoje = dateToISO(new Date());
  const nova = 'produto' in alvo;
  const erros = errosDaCompra(form, hoje, nova ? undefined : alvo.compra.compradoEm);
  const invalido = Object.keys(erros).length > 0 || !compraCompleta(form) || dataIncompleta;
  const fim = fimDaVigia(form.compradoEm, hoje);
  const vigiar = vigiaMarcada && fim !== null;
  const mudar = (campo: keyof FormCompra, valor: string) => setForm((atual) => ({ ...atual, [campo]: valor }));

  const gravar = () => {
    const compra = paraCompraInput(form);
    return nova
      ? precosService.registrarCompra({ produtoId: alvo.produto.id, vigiar, compra }).then(avisoDaNova)
      : precosService.atualizarCompra(alvo.compra.id, compra).then((c) => avisoDaEdicao(alvo.compra, c, hoje));
  };

  const salvar = () => {
    if (invalido) return;
    setSalvando(true);
    setErro(null);
    gravar()
      .then((aviso) => {
        onGravada(aviso);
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
          Produto <b>{nova ? alvo.produto.nome : alvo.compra.produto}</b>
          {!nova && vigiandoAte(alvo.compra, hoje) && '. Mudar a data muda também o prazo da vigia.'}
        </Typography>
        <TextField
          label="Valor pago (R$)"
          value={form.valor}
          onChange={(e) => mudar('valor', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          error={!!erros.valor}
          helperText={erros.valor ?? 'O que foi pago na hora, sem descontar o cashback'}
          required
          autoFocus
        />
        <TextField
          label="Loja"
          value={form.loja}
          onChange={(e) => mudar('loja', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 120 } }}
        />
        <CampoDeDataOuHora
          type="date"
          label="Data da compra"
          value={form.compradoEm}
          incompleto={dataIncompleta}
          avisoDeIncompleto="Complete a data"
          error={!!erros.compradoEm}
          helperText={erros.compradoEm}
          aoMudar={(valor) => mudar('compradoEm', valor)}
          aoConferir={setDataIncompleta}
          required
        />
        {nova && (
          <Stack>
            <FormControlLabel
              control={
                <Checkbox
                  checked={vigiar}
                  disabled={fim === null}
                  onChange={(e) => setVigiaMarcada(e.target.checked)}
                />
              }
              label={`Vigiar por ${DIAS_DE_VIGIA} dias depois da compra`}
            />
            <Typography variant="body2" color="text.secondary">
              {vigiar
                ? `O robô continua buscando até ${diaMes(fim)}, e o sino avisa se ficar mais barato que o pago.`
                : 'O produto fica pausado: o robô para de buscar.'}
            </Typography>
          </Stack>
        )}
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
