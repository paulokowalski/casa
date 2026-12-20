import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { crescimentoApi } from '../../services/crescimento';
import { SeletorFotos } from './SeletorFotos';
import { descartarNovas } from './fotos';
import { hojeISO } from './formato';
import {
  camposInvalidos,
  dadosDoRegistro,
  formInicialDoRegistro,
  rotuloDaDescricao,
  temCampoInvalido,
  temMedidas,
  type FormDoRegistro,
} from './registroDialog';
import type { Crianca, Foto, Registro, TipoRegistro } from '../../types/crescimento';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { CamposDaConsulta, EscolhaDoTipo, MedidasDoRegistro, type MudarCampoDoRegistro } from './CamposDoRegistro';
import { mensagemDoErro } from '../../utils/erros';

/** Novo registro do diário ou edição de um existente. */
export function RegistroDialog({
  crianca,
  aberto,
  registro = null,
  tipoInicial = 'MOMENTO',
  onFechar,
  onSalvo,
}: Readonly<{
  crianca: Crianca;
  aberto: boolean;
  registro?: Registro | null;
  tipoInicial?: TipoRegistro;
  onFechar: () => void;
  onSalvo: (r: Registro | null) => void;
}>) {
  const [form, setForm] = useState<FormDoRegistro>(() => formInicialDoRegistro(registro, tipoInicial, hojeISO()));
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [enviandoFotos, setEnviandoFotos] = useState(false);
  const novas = useRef(new Set<string>());
  /** salvando ou enviando fotos: não deixa salvar nem fechar no meio */
  const travado = salvando || enviandoFotos;

  useEffect(() => {
    if (!aberto) return;
    setForm(formInicialDoRegistro(registro, tipoInicial, hojeISO()));
    setFotos(registro?.fotos ?? []);
    setErro(null);
    novas.current.clear();
  }, [aberto, registro, tipoInicial]);

  const mudar: MudarCampoDoRegistro = (campo, valor) => setForm((atual) => ({ ...atual, [campo]: valor }));

  async function fechar() {
    await descartarNovas(novas.current);
    onFechar();
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const dados = dadosDoRegistro(form, registro, fotos);
      const r = registro
        ? await crescimentoApi.atualizarRegistro(crianca.id, registro.id, dados)
        : await crescimentoApi.criarRegistro(crianca.id, dados);
      novas.current.clear();
      onSalvo(r);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível salvar o registro.'));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!registro) return;
    setSalvando(true);
    try {
      await crescimentoApi.excluirRegistro(crianca.id, registro.id);
      setConfirmarExclusao(false);
      onSalvo(null);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível excluir o registro.'));
      setConfirmarExclusao(false);
    } finally {
      setSalvando(false);
    }
  }

  const invalidos = camposInvalidos(form);
  const { tipo } = form;
  return (
    <>
      <Modal
        open={aberto}
        onClose={travado ? () => undefined : fechar}
        title={registro ? 'Editar registro' : 'Novo registro'}
        actions={
          <>
            {registro && (
              <Button color="error" onClick={() => setConfirmarExclusao(true)} disabled={travado} sx={{ mr: 'auto' }}>
                Excluir
              </Button>
            )}
            <Button variant="outlined" onClick={fechar} disabled={travado}>
              Cancelar
            </Button>
            <BotaoComEspera onClick={salvar} disabled={travado || temCampoInvalido(invalidos)} ocupado={salvando}>
              Salvar
            </BotaoComEspera>
          </>
        }
      >
        <Stack spacing={2}>
          <EscolhaDoTipo tipo={tipo} mudar={mudar} />
          {registro?.album && <Alert severity="info">Este registro está no álbum: {registro.album.rotulo}.</Alert>}
          <TextField
            label="Data"
            type="date"
            value={form.data}
            onChange={(e) => mudar('data', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: crianca.nascimento, max: hojeISO() } }}
          />
          {temMedidas(tipo) && (
            <MedidasDoRegistro
              form={form}
              mudar={mudar}
              invalidos={invalidos}
              focarNoPeso={tipo === 'PESAGEM' && !registro}
            />
          )}
          {tipo === 'CONSULTA' && <CamposDaConsulta form={form} mudar={mudar} />}
          <TextField
            label={rotuloDaDescricao(tipo)}
            value={form.descricao}
            onChange={(e) => mudar('descricao', e.target.value)}
            multiline
            minRows={tipo === 'MOMENTO' ? 3 : 2}
            slotProps={{ htmlInput: { maxLength: 3000 } }}
            autoFocus={tipo === 'MOMENTO' && !registro}
          />
          <SeletorFotos
            criancaId={crianca.id}
            fotos={fotos}
            onChange={setFotos}
            novas={novas}
            onEnviando={setEnviandoFotos}
          />
          {erro && <Alert severity="error">{erro}</Alert>}
        </Stack>
      </Modal>
      <ConfirmDialog
        open={confirmarExclusao}
        title="Excluir registro?"
        description="As fotos e as medidas deste registro também serão apagadas."
        confirmLabel="Excluir"
        destructive
        loading={salvando}
        onConfirm={excluir}
        onClose={() => setConfirmarExclusao(false)}
      />
    </>
  );
}
