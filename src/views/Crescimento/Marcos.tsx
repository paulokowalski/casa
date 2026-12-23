import { useEffect, useState, useCallback } from 'react';
import { Alert, Box, Stack, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { hojeISO } from './formato';
import { useCarregar } from './useCarregar';
import type { FaixaMarcos, Marco } from '../../types/crescimento';
import type { PropsAba } from '.';
import {
  ajudaDaData,
  avisoAoDesmarcar,
  avisoDosMarcos,
  correcaoDoPrematuro,
  dataAproximada,
  pedeConfirmacaoParaDesmarcar,
} from './faixasDosMarcos';
import { FaixaDosMarcos } from './FaixaDosMarcos';
import { mensagemDoErro } from '../../utils/erros';

interface MarcoEmEdicao {
  marco: Marco;
  aproximada: boolean;
}

export function MarcosTela({ crianca, versao }: Readonly<PropsAba>) {
  const { notify } = useToast();
  const { dados, erro, recarregar, setDados } = useCarregar(
    useCallback(() => crescimentoApi.marcos(crianca.id), [crianca.id]),
    versao,
  );
  const [aberta, setAberta] = useState<string | false>(false);
  const [editando, setEditando] = useState<MarcoEmEdicao | null>(null);
  const [desmarcando, setDesmarcando] = useState<Marco | null>(null);
  const [data, setData] = useState('');
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    if (dados && aberta === false) setAberta(dados.faixaAtualId ?? '');
  }, [dados, aberta]);

  async function executar(id: string, acao: () => Promise<unknown>, falha: string) {
    setOcupado(id);
    try {
      await acao();
      setDados(await crescimentoApi.marcos(crianca.id));
      return true;
    } catch (e) {
      notify(mensagemDoErro(e, falha), 'error');
      return false;
    } finally {
      setOcupado(null);
    }
  }

  const faixaDoMarco = (m: Marco): FaixaMarcos | undefined => dados?.faixas.find((f) => f.marcos.includes(m));

  function editar(m: Marco) {
    const faixa = faixaDoMarco(m);
    const aproximada = faixa?.situacao === 'PASSADA';
    setEditando({ marco: m, aproximada });
    setData(
      m.atingidoEm ??
        (faixa && aproximada
          ? dataAproximada(crianca.nascimento, faixa, hojeISO(), correcaoDoPrematuro(crianca))
          : hojeISO()),
    );
    setNota(m.nota ?? '');
  }

  function alternar(m: Marco) {
    if (m.situacao === 'ATINGIDO') {
      if (pedeConfirmacaoParaDesmarcar(m)) setDesmarcando(m);
      else void executar(m.id, () => crescimentoApi.desmarcar(crianca.id, m.id), 'Não foi possível desmarcar.');
      return;
    }
    if (m.situacao === 'ATENCAO') {
      editar(m);
      return;
    }
    void executar(m.id, () => crescimentoApi.marcar(crianca.id, m.id), 'Não foi possível marcar.');
  }

  async function desmarcar() {
    if (!desmarcando) return;
    const marco = desmarcando;
    setDesmarcando(null);
    await executar(marco.id, () => crescimentoApi.desmarcar(crianca.id, marco.id), 'Não foi possível desmarcar.');
  }

  async function salvarDetalhe() {
    if (!editando || !data) return;
    const { marco } = editando;
    const salvou = await executar(
      marco.id,
      () => crescimentoApi.marcar(crianca.id, marco.id, data, nota),
      'Não foi possível salvar.',
    );
    if (salvou) setEditando(null);
  }

  async function marcarFase(f: FaixaMarcos) {
    setOcupado(f.id);
    try {
      setDados(await crescimentoApi.marcarFase(crianca.id, f.id));
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível marcar a fase.'), 'error');
    } finally {
      setOcupado(null);
    }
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
          onMarcarFase={marcarFase}
        />
      ))}
      <Typography variant="caption" sx={{ display: 'block', mt: 2 }}>
        Fonte: {dados.fonte}.
      </Typography>
      <Modal
        open={editando !== null}
        onClose={() => setEditando(null)}
        title={editando?.marco.texto}
        maxWidth="xs"
        actions={
          <AcoesDoDialogo
            onCancelar={() => setEditando(null)}
            onClick={salvarDetalhe}
            ocupado={Boolean(ocupado)}
            disabled={!data}
          >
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
            required
            error={!data}
            helperText={ajudaDaData(data, editando?.aproximada ?? false)}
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
      <ConfirmDialog
        open={desmarcando !== null}
        title="Desmarcar este marco?"
        description={desmarcando ? `${desmarcando.texto}. ${avisoAoDesmarcar(desmarcando)}` : ''}
        confirmLabel="Desmarcar"
        destructive
        onConfirm={desmarcar}
        onClose={() => setDesmarcando(null)}
      />
    </Box>
  );
}
