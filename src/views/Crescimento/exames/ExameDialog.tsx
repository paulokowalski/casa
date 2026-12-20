import { mensagemDoErro } from '../../../utils/erros';
import { useEffect, useState } from 'react';
import { Alert, Stack, TextField } from '@mui/material';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import { Modal } from '../../../components/ui/Modal';
import { useToast } from '../../../contexts/ToastContext';
import { crescimentoApi } from '../../../services/crescimento';
import { hojeISO } from '../formato';
import type { Crianca, Exame } from '../../../types/crescimento';
import { AcoesDoDialogo } from '../../../components/ui/AcoesDoDialogo';
import { tamanho, nomeSugerido, type Edicao } from './apoio';

/** Enviar um exame novo (com o arquivo escolhido) ou editar nome, data e observação de um existente. */
export function ExameDialog({
  crianca,
  edicao,
  onFechar,
  onSalvo,
}: Readonly<{ crianca: Crianca; edicao: Edicao | null; onFechar: () => void; onSalvo: (e: Exame) => void }>) {
  const { notify } = useToast();
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState('');
  const [observacao, setObservacao] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!edicao) return;
    setTitulo(edicao.exame?.titulo ?? (edicao.arquivo ? nomeSugerido(edicao.arquivo) : ''));
    setData(edicao.exame?.data ?? hojeISO());
    setObservacao(edicao.exame?.observacao ?? '');
  }, [edicao]);

  const hoje = hojeISO();
  const dataInvalida = !data || data > hoje;
  const pode = titulo.trim().length > 0 && !dataInvalida && !ocupado;

  async function salvar() {
    if (!edicao || !pode) return;
    setOcupado(true);
    const corpo = { titulo: titulo.trim(), data, observacao: observacao.trim() || null };
    try {
      if (edicao.exame) {
        onSalvo(await crescimentoApi.atualizarExame(crianca.id, edicao.exame.id, corpo));
        notify('Exame salvo');
      } else if (edicao.arquivo) {
        const e = await crescimentoApi.enviarExame(crianca.id, edicao.arquivo, corpo);
        onSalvo(e);
        notify(e.jaExistia ? `Este arquivo já estava guardado como "${e.titulo}"` : 'Exame enviado');
      }
    } catch (err) {
      notify(mensagemDoErro(err), 'error');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Modal
      open={edicao !== null}
      onClose={() => !ocupado && onFechar()}
      title={edicao?.exame ? 'Editar exame' : 'Enviar exame'}
      actions={
        <AcoesDoDialogo onCancelar={onFechar} onClick={salvar} disabled={!pode} ocupado={ocupado}>
          {edicao?.exame ? 'Salvar' : 'Enviar'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2} sx={{ pt: 0.5 }}>
        {edicao?.arquivo && (
          <Alert severity="info" icon={<UploadFileRoundedIcon />}>
            {edicao.arquivo.name} · {tamanho(edicao.arquivo.size)}
          </Alert>
        )}
        <TextField
          label="Nome do exame"
          placeholder="Hemograma, ultrassom, teste do pezinho…"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 120 } }}
          required
          autoFocus
        />
        <TextField
          label="Data do exame"
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          error={data > hoje}
          helperText={data > hoje ? 'A data não pode ser no futuro' : ' '}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hoje } }}
          required
        />
        <TextField
          label="Observação"
          placeholder="Laboratório, médico que pediu, resultado…"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          multiline
          minRows={2}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />
      </Stack>
    </Modal>
  );
}
