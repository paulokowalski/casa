import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Stack, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { crescimentoApi } from '../../services/crescimento';
import { SeletorFotos } from './SeletorFotos';
import { descartarNovas } from './fotos';
import { hojeISO } from './formato';
import {
  avisoDaExclusao,
  avisosDasMedidas,
  camposInvalidos,
  consultaFechada,
  dadosDoRegistro,
  faltaResponder,
  formDaMarcada,
  formInicialDoRegistro,
  rotuloDaDescricao,
  temCampoInvalido,
  temMedidas,
  type FormDoRegistro,
  type RespostaDaMarcada,
} from './registroDialog';
import { marcadaMaisPerto } from './consultas/consultas';
import { ConferenciaDaMarcada } from './consultas/ConferenciaDaMarcada';
import { useMarcadasEmAberto } from './consultas/useMarcadasEmAberto';
import { useMedicoesAnteriores } from './useMedicoesAnteriores';
import type { ConsultaMarcada, Crianca, Foto, Registro, TipoRegistro } from '../../types/crescimento';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { CamposDaConsulta, EscolhaDoTipo, MedidasDoRegistro, type MudarCampoDoRegistro } from './CamposDoRegistro';
import { mensagemDoErro } from '../../utils/erros';

const formInicial = (registro: Registro | null, tipoInicial: TipoRegistro, consulta: ConsultaMarcada | null) =>
  consulta ? formDaMarcada(consulta, hojeISO()) : formInicialDoRegistro(registro, tipoInicial, hojeISO());

const respostaInicial = (consulta: ConsultaMarcada | null): RespostaDaMarcada | null =>
  consulta && { id: consulta.id, ehEla: true };

/** Novo registro do diário ou edição de um existente. */
export function RegistroDialog({
  crianca,
  aberto,
  registro = null,
  tipoInicial = 'MOMENTO',
  consulta = null,
  onFechar,
  onSalvo,
}: Readonly<{
  crianca: Crianca;
  aberto: boolean;
  registro?: Registro | null;
  tipoInicial?: TipoRegistro;
  consulta?: ConsultaMarcada | null;
  onFechar: () => void;
  onSalvo: (r: Registro | null) => void;
}>) {
  const [form, setForm] = useState<FormDoRegistro>(() => formInicial(registro, tipoInicial, consulta));
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [enviandoFotos, setEnviandoFotos] = useState(false);
  const [resposta, setResposta] = useState<RespostaDaMarcada | null>(() => respostaInicial(consulta));
  const abertas = useMarcadasEmAberto(crianca.id, aberto && !registro && !consulta);
  const medicoes = useMedicoesAnteriores(crianca.id, aberto);
  const novas = useRef(new Set<string>());
  /** salvando ou enviando fotos: não deixa salvar nem fechar no meio */
  const travado = salvando || enviandoFotos;

  useEffect(() => {
    if (!aberto) return;
    setForm(formInicial(registro, tipoInicial, consulta));
    setFotos(registro?.fotos ?? []);
    setErro(null);
    setResposta(respostaInicial(consulta));
    novas.current.clear();
  }, [aberto, registro, tipoInicial, consulta]);

  const mudar: MudarCampoDoRegistro = (campo, valor) => setForm((atual) => ({ ...atual, [campo]: valor }));

  const ehConsulta = form.tipo === 'CONSULTA';
  const marcada = ehConsulta ? (consulta ?? marcadaMaisPerto(abertas.marcadas, form.data)) : null;

  const esperaDaMarcada = ehConsulta && (abertas.situacao === 'conferindo' || faltaResponder(marcada, resposta));

  async function fechar() {
    await descartarNovas(novas.current);
    onFechar();
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const dados = {
        ...dadosDoRegistro(form, registro, fotos),
        consultaMarcadaId: consultaFechada(marcada, resposta),
      };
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
  const avisos = avisosDasMedidas(form, medicoes, registro?.medicao?.id ?? null);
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
            <BotaoComEspera
              onClick={salvar}
              disabled={travado || temCampoInvalido(invalidos) || esperaDaMarcada}
              ocupado={salvando}
            >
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
              avisos={avisos}
              focarNoPeso={tipo === 'PESAGEM' && !registro}
            />
          )}
          {ehConsulta && (
            <ConferenciaDaMarcada
              marcada={marcada}
              naoConferiu={abertas.situacao === 'falhou'}
              resposta={resposta}
              responder={setResposta}
            />
          )}
          {ehConsulta && <CamposDaConsulta form={form} mudar={mudar} />}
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
        description={avisoDaExclusao(registro, hojeISO())}
        confirmLabel="Excluir"
        destructive
        loading={salvando}
        onConfirm={excluir}
        onClose={() => setConfirmarExclusao(false)}
      />
    </>
  );
}
