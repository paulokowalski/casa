import { useMemo, useRef, useState, useCallback } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { useCarregar } from './useCarregar';
import type { Exame } from '../../types/crescimento';
import type { PropsAba } from '.';
import { Grade } from '../../components/ui/Grade';
import { ACEITOS, type Edicao } from './exames/apoio';
import { VisualizadorExame } from './exames/VisualizadorExame';
import { ExameDialog } from './exames/ExameDialog';
import { CartaoExame, SemExames } from './exames/CartaoExame';
import { examesPorAno, grandeDemais, textoDaQuantidade } from './exames/listaDeExames';
import { mensagemDoErro } from '../../utils/erros';

export function ExamesTela({ crianca, versao }: Readonly<PropsAba>) {
  const { notify } = useToast();
  const { dados, erro, recarregar } = useCarregar(
    useCallback(() => crescimentoApi.exames(crianca.id), [crianca.id]),
    versao,
  );
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [aberto, setAberto] = useState<Exame | null>(null);
  const [aExcluir, setAExcluir] = useState<Exame | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const porAno = useMemo(() => examesPorAno(dados ?? []), [dados]);

  function escolher(arquivos: FileList | null) {
    const arquivo = arquivos?.[0];
    if (input.current) input.current.value = '';
    if (!arquivo) return;
    if (grandeDemais(arquivo.size)) {
      notify('O arquivo é grande demais. O limite é de 25 MB.', 'error');
      return;
    }
    setEdicao({ exame: null, arquivo });
  }

  function pedirExclusao(e: Exame) {
    if (excluindo) return;
    setErroExcluir(null);
    setAExcluir(e);
  }

  async function excluir() {
    if (!aExcluir || excluindo) return;
    setExcluindo(true);
    setErroExcluir(null);
    try {
      await crescimentoApi.excluirExame(crianca.id, aExcluir.id);
      setAExcluir(null);
      setAberto(null);
      notify('Exame excluído');
      recarregar();
    } catch (err) {
      setErroExcluir(mensagemDoErro(err, 'Não foi possível excluir o exame.'));
    } finally {
      setExcluindo(false);
    }
  }

  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return <Carregando />;

  return (
    <Box sx={{ maxWidth: 820, pb: 4 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 200 }}>
          <Typography sx={{ fontWeight: 700 }}>{textoDaQuantidade(dados.length)}</Typography>
          <Typography variant="body2" color="text.secondary">
            Resultados em PDF ou foto (JPG, PNG), vistos só pela família.
          </Typography>
        </Box>
        {crianca.podeEditar && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => input.current?.click()}>
            Enviar exame
          </Button>
        )}
        <input
          ref={input}
          type="file"
          accept={ACEITOS}
          hidden
          aria-label="Arquivo do exame"
          onChange={(e) => escolher(e.target.files)}
        />
      </Stack>

      {dados.length === 0 && <SemExames podeEditar={crianca.podeEditar} />}

      {porAno.map(([ano, lista]) => (
        <Box key={ano} sx={{ mb: 3 }}>
          <Typography component="h2" variant="overline" color="text.secondary" sx={{ fontWeight: 700 }}>
            {ano}
          </Typography>
          <Grade colunas={{ xs: 1, sm: 2 }} sx={{ gap: 1.5 }}>
            {lista.map((e) => (
              <CartaoExame key={e.id} exame={e} onAbrir={() => setAberto(e)} />
            ))}
          </Grade>
        </Box>
      ))}

      <ExameDialog
        crianca={crianca}
        edicao={edicao}
        onFechar={() => setEdicao(null)}
        onSalvo={(e) => {
          setEdicao(null);
          if (aberto?.id === e.id) setAberto(e);
          recarregar();
        }}
      />
      <VisualizadorExame
        crianca={crianca}
        exame={aberto}
        onFechar={() => setAberto(null)}
        onEditar={(e) => setEdicao({ exame: e, arquivo: null })}
        onExcluir={pedirExclusao}
        excluindo={excluindo}
      />
      <ConfirmDialog
        open={aExcluir !== null}
        title="Excluir exame"
        description={`Excluir o exame "${aExcluir?.titulo ?? ''}"? O arquivo também será apagado.`}
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={excluir}
        onClose={() => setAExcluir(null)}
      />
    </Box>
  );
}
