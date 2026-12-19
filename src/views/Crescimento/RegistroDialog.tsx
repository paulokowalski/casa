import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { crescimentoApi } from '../../services/crescimento';
import { SeletorFotos } from './SeletorFotos';
import { descartarNovas } from './fotos';
import { AVISO_NUMERO, hojeISO } from './formato';
import {
  camposInvalidos,
  dadosDoRegistro,
  formInicialDoRegistro,
  rotuloDaDescricao,
  temCampoInvalido,
  temMedidas,
  type CampoDeMedida,
  type CamposInvalidos,
  type FormDoRegistro,
} from './registroDialog';
import type { Crianca, Foto, Registro, TipoRegistro } from '../../types/crescimento';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { Grade } from '../../components/ui/Grade';

type MudarCampoDoRegistro = <K extends keyof FormDoRegistro>(campo: K, valor: FormDoRegistro[K]) => void;

const TIPOS: { valor: TipoRegistro; rotulo: string; icone: React.ReactNode }[] = [
  { valor: 'MOMENTO', rotulo: 'Momento', icone: <FavoriteBorderRoundedIcon fontSize="small" /> },
  { valor: 'PESAGEM', rotulo: 'Pesagem', icone: <MonitorWeightOutlinedIcon fontSize="small" /> },
  { valor: 'CONSULTA', rotulo: 'Consulta', icone: <MedicalServicesOutlinedIcon fontSize="small" /> },
];

const MEDIDAS: { campo: CampoDeMedida; rotulo: string }[] = [
  { campo: 'peso', rotulo: 'Peso (kg)' },
  { campo: 'comprimento', rotulo: 'Altura (cm)' },
  { campo: 'perimetro', rotulo: 'Cabeça (cm)' },
];

function MedidasDoRegistro({
  form,
  mudar,
  invalidos,
  focarNoPeso,
}: Readonly<{ form: FormDoRegistro; mudar: MudarCampoDoRegistro; invalidos: CamposInvalidos; focarNoPeso: boolean }>) {
  return (
    <Grade colunas={3} sx={{ gap: 1 }}>
      {MEDIDAS.map(({ campo, rotulo }) => (
        <TextField
          key={campo}
          label={rotulo}
          value={form[campo]}
          onChange={(e) => mudar(campo, e.target.value)}
          error={invalidos[campo]}
          helperText={invalidos[campo] ? AVISO_NUMERO : undefined}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          autoFocus={campo === 'peso' && focarNoPeso}
        />
      ))}
    </Grade>
  );
}

function CamposDaConsulta({ form, mudar }: Readonly<{ form: FormDoRegistro; mudar: MudarCampoDoRegistro }>) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, gap: 1 }}>
      <TextField
        label="Profissional ou local"
        value={form.profissional}
        onChange={(e) => mudar('profissional', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 80 } }}
      />
      <TextField
        label="Retorno"
        type="date"
        value={form.retorno}
        onChange={(e) => mudar('retorno', e.target.value)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.data } }}
      />
    </Box>
  );
}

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
      setErro((e as Error).message);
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
      setErro((e as Error).message);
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
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={tipo}
            onChange={(_e, novo: TipoRegistro | null) => novo && mudar('tipo', novo)}
            aria-label="Tipo de registro"
          >
            {TIPOS.map((t) => (
              <ToggleButton key={t.valor} value={t.valor} sx={{ gap: 0.75 }}>
                {t.icone}
                {t.rotulo}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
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
