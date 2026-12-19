import { useMemo, useRef, useState, useCallback } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import UploadFileRoundedIcon from '@mui/icons-material/UploadFileRounded';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { cor } from './estilo';
import { dataCurta } from './formato';
import { useCarregar } from './useCarregar';
import type { Exame } from '../../types/crescimento';
import type { PropsAba } from '.';
import { Grade } from '../../components/ui/Grade';
import { ACEITOS, LIMITE, tamanho, type Edicao } from './exames/apoio';
import { VisualizadorExame } from './exames/VisualizadorExame';
import { ExameDialog } from './exames/ExameDialog';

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

  const porAno = useMemo(() => {
    const grupos = new Map<string, Exame[]>();
    for (const e of dados ?? []) {
      const ano = e.data.slice(0, 4);
      grupos.set(ano, [...(grupos.get(ano) ?? []), e]);
    }
    return [...grupos.entries()];
  }, [dados]);

  function escolher(arquivos: FileList | null) {
    const arquivo = arquivos?.[0];
    if (input.current) input.current.value = '';
    if (!arquivo) return;
    if (arquivo.size > LIMITE) {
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
      setErroExcluir((err as Error).message);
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
          <Typography sx={{ fontWeight: 700 }}>
            {dados.length === 0
              ? 'Nenhum exame guardado'
              : `${dados.length} ${dados.length === 1 ? 'exame' : 'exames'}`}
          </Typography>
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

      {dados.length === 0 && (
        <Box
          sx={{
            textAlign: 'center',
            py: 6,
            px: 2,
            border: `2px dashed ${cor.borda}`,
            borderRadius: 4,
            color: 'text.secondary',
          }}
        >
          <UploadFileRoundedIcon sx={{ fontSize: 48, color: cor.lilasForte, mb: 1 }} />
          <Typography>
            {crianca.podeEditar
              ? 'Envie hemogramas, ultrassons, teste do pezinho e outros resultados para tê-los sempre à mão nas consultas.'
              : 'Os responsáveis ainda não enviaram exames.'}
          </Typography>
        </Box>
      )}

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

function CartaoExame({ exame, onAbrir }: Readonly<{ exame: Exame; onAbrir: () => void }>) {
  const pdf = exame.tipo === 'PDF';
  return (
    <Stack
      component="button"
      type="button"
      onClick={onAbrir}
      aria-label={`Ver exame ${exame.titulo}`}
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        p: 1.5,
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        bgcolor: cor.papel,
        border: `1px solid ${cor.borda}`,
        borderRadius: 3,
        minWidth: 0,
        transition: 'border-color .15s, transform .15s',
        '&:hover': { borderColor: cor.lilas, transform: 'translateY(-1px)' },
        '&:focus-visible': { outline: `2px solid ${cor.lilasForte}`, outlineOffset: 2 },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          flexShrink: 0,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: pdf ? cor.rosaClaro : cor.azulClaro,
          color: pdf ? cor.rosaForte : cor.azulForte,
        }}
      >
        {pdf ? <PictureAsPdfOutlinedIcon /> : <ImageOutlinedIcon />}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 700 }} noWrap>
          {exame.titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary" noWrap>
          {dataCurta(exame.data)} · {pdf ? 'PDF' : 'Imagem'} · {tamanho(exame.bytes)}
        </Typography>
        {exame.observacao && (
          <Typography variant="body2" color="text.secondary" noWrap>
            {exame.observacao}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
