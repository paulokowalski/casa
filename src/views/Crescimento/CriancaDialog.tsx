import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { crescimentoApi } from '../../services/crescimento';
import { SeletorFotos } from './SeletorFotos';
import { descartarNovas } from './fotos';
import type { Crianca, Foto } from '../../types/crescimento';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { CamposDaCrianca, type MudarCampoDaCrianca } from './CamposDaCrianca';
import { dadosDaCrianca, formDaCrianca, nomeConfere, podeSalvarCrianca, type FormDaCrianca } from './fichaDaCrianca';
import { mensagemDoErro } from '../../utils/erros';

/** Cadastro ou edição da criança (com a foto de perfil). */
export function CriancaDialog({
  familiaId,
  aberto,
  crianca,
  onFechar,
  onSalvo,
}: Readonly<{
  familiaId: string;
  aberto: boolean;
  crianca?: Crianca | null;
  onFechar: () => void;
  onSalvo: (c: Crianca | null) => void;
}>) {
  const [form, setForm] = useState<FormDaCrianca>(() => formDaCrianca(crianca));
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [confirmacao, setConfirmacao] = useState('');
  const [enviandoFotos, setEnviandoFotos] = useState(false);
  const novas = useRef(new Set<string>());
  /** salvando ou enviando a foto: não deixa salvar nem fechar no meio */
  const travado = salvando || enviandoFotos;
  const confere = nomeConfere(confirmacao, crianca);
  const mudar: MudarCampoDaCrianca = (campo, valor) => setForm((atual) => ({ ...atual, [campo]: valor }));

  useEffect(() => {
    if (!aberto) return;
    setForm(formDaCrianca(crianca));
    setFotos(crianca?.foto ? [crianca.foto] : []);
    setErro(null);
    novas.current.clear();
  }, [aberto, crianca]);

  async function fechar() {
    await descartarNovas(novas.current);
    onFechar();
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const dados = dadosDaCrianca(form, crianca, fotos);
      // a foto de perfil se escolhe depois de criar: a foto pertence à criança
      const c = crianca
        ? await crescimentoApi.atualizarCrianca(crianca.id, dados)
        : await crescimentoApi.criarCrianca(familiaId, dados);
      await descartarNovas(novas.current, c.foto ? [c.foto.id] : []);
      onSalvo(c);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível salvar a criança.'));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!crianca) return;
    setSalvando(true);
    try {
      await crescimentoApi.excluirCrianca(crianca.id);
      setConfirmar(false);
      setConfirmacao('');
      onSalvo(null);
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível excluir a criança.'));
      setConfirmar(false);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Modal
        open={aberto}
        onClose={travado ? () => undefined : fechar}
        title={crianca ? `Dados de ${crianca.nome}` : 'Nova criança'}
        actions={
          <>
            {crianca && (
              <Button color="error" onClick={() => setConfirmar(true)} disabled={travado} sx={{ mr: 'auto' }}>
                Excluir
              </Button>
            )}
            <Button variant="outlined" onClick={fechar} disabled={travado}>
              Cancelar
            </Button>
            <BotaoComEspera onClick={salvar} disabled={travado || !podeSalvarCrianca(form)} ocupado={salvando}>
              Salvar
            </BotaoComEspera>
          </>
        }
      >
        <Stack spacing={2}>
          {crianca && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Foto de perfil
              </Typography>
              <Box sx={{ maxWidth: 200 }}>
                <SeletorFotos
                  criancaId={crianca.id}
                  fotos={fotos}
                  onChange={(f) => setFotos(f.slice(-1))}
                  novas={novas}
                  onEnviando={setEnviandoFotos}
                />
              </Box>
            </Box>
          )}
          <TextField
            label="Nome"
            value={form.nome}
            onChange={(e) => mudar('nome', e.target.value)}
            autoFocus={!crianca}
          />
          <CamposDaCrianca form={form} mudar={mudar} />
          {erro && <Alert severity="error">{erro}</Alert>}
        </Stack>
      </Modal>
      <ConfirmDialog
        open={confirmar}
        title={`Excluir ${crianca?.nome ?? ''}?`}
        description="Apaga para sempre todas as medidas, fotos, registros, marcos e vacinas. Para confirmar, escreva o nome."
        confirmLabel="Excluir tudo"
        destructive
        loading={salvando}
        confirmDisabled={!confere}
        onConfirm={() => confere && excluir()}
        onClose={() => {
          setConfirmar(false);
          setConfirmacao('');
        }}
      >
        <TextField
          fullWidth
          size="small"
          sx={{ mt: 2 }}
          placeholder={crianca?.nome}
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
          error={confirmacao.trim() !== '' && !confere}
          helperText={confirmacao.trim() !== '' && !confere ? 'O nome não confere' : undefined}
        />
      </ConfirmDialog>
    </>
  );
}
