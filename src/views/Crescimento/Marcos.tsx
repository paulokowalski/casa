import { useEffect, useState, useCallback } from 'react';
import { Alert, Box, Stack, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { hojeISO } from './formato';
import { useCarregar } from './useCarregar';
import type { Marco } from '../../types/crescimento';
import type { PropsAba } from '.';
import { avisoDosMarcos } from './faixasDosMarcos';
import { FaixaDosMarcos } from './FaixaDosMarcos';
import { mensagemDoErro } from '../../utils/erros';

export function MarcosTela({ crianca, versao }: Readonly<PropsAba>) {
  const { notify } = useToast();
  const { dados, erro, recarregar, setDados } = useCarregar(
    useCallback(() => crescimentoApi.marcos(crianca.id), [crianca.id]),
    versao,
  );
  const [aberta, setAberta] = useState<string | false>(false);
  const [editando, setEditando] = useState<Marco | null>(null);
  const [data, setData] = useState('');
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    if (dados && aberta === false) setAberta(dados.faixaAtualId);
  }, [dados, aberta]);

  async function alternar(m: Marco) {
    setOcupado(m.id);
    try {
      if (m.situacao === 'ATINGIDO') await crescimentoApi.desmarcar(crianca.id, m.id);
      else await crescimentoApi.marcar(crianca.id, m.id);
      setDados(await crescimentoApi.marcos(crianca.id));
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível marcar.'), 'error');
    } finally {
      setOcupado(null);
    }
  }

  async function salvarDetalhe() {
    if (!editando) return;
    setOcupado(editando.id);
    try {
      await crescimentoApi.marcar(crianca.id, editando.id, data, nota);
      setDados(await crescimentoApi.marcos(crianca.id));
      setEditando(null);
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível salvar.'), 'error');
    } finally {
      setOcupado(null);
    }
  }

  function editar(m: Marco) {
    setEditando(m);
    setData(m.atingidoEm ?? hojeISO());
    setNota(m.nota ?? '');
  }

  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return <Carregando />;

  return (
    <Box sx={{ maxWidth: 820 }}>
      <Alert severity={dados.marcosAtencao > 0 ? 'warning' : 'info'} sx={{ mb: 2 }}>
        {avisoDosMarcos(dados)}
      </Alert>
      {dados.faixas.map((f) => (
        <FaixaDosMarcos
          key={f.id}
          f={f}
          aberta={aberta === f.id}
          onAbrir={setAberta}
          podeEditar={crianca.podeEditar}
          ocupado={ocupado}
          onAlternar={alternar}
          onEditar={editar}
        />
      ))}
      <Typography variant="caption" sx={{ display: 'block', mt: 2 }}>
        Fonte: {dados.fonte}.
      </Typography>
      <Modal
        open={editando !== null}
        onClose={() => setEditando(null)}
        title={editando?.texto}
        maxWidth="xs"
        actions={
          <AcoesDoDialogo onCancelar={() => setEditando(null)} onClick={salvarDetalhe} ocupado={Boolean(ocupado)}>
            Salvar
          </AcoesDoDialogo>
        }
      >
        <Stack spacing={2}>
          <TextField
            label="Quando aconteceu"
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: crianca.nascimento, max: hojeISO() } }}
          />
          <TextField
            label="Anotação"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </Stack>
      </Modal>
    </Box>
  );
}
