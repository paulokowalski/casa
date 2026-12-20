import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { crescimentoApi } from '../../../services/crescimento';
import { cor, visor } from '../estilo';
import { dataLonga } from '../formato';
import type { Crianca, Exame } from '../../../types/crescimento';
import { mensagemDoErro } from '../../../utils/erros';

/** Abre o exame em tela cheia: imagem na tela, PDF embutido (no celular, botão para abrir no leitor de PDF). */
export function VisualizadorExame({
  crianca,
  exame,
  onFechar,
  onEditar,
  onExcluir,
  excluindo,
}: Readonly<{
  crianca: Crianca;
  exame: Exame | null;
  onFechar: () => void;
  onEditar: (e: Exame) => void;
  onExcluir: (e: Exame) => void;
  /** enquanto a exclusão roda, o botão Excluir fica desativado */
  excluindo: boolean;
}>) {
  const [url, setUrl] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  // celulares (Chrome do Android não mostra PDF embutido): PDF abre no leitor do aparelho
  const toque = useMediaQuery('(pointer: coarse)');
  const exameId = exame?.id;

  useEffect(() => {
    if (!exameId) return;
    let ativo = true;
    let criado: string | null = null;
    setUrl(null);
    setErro(null);
    crescimentoApi
      .arquivoExame(crianca.id, exameId)
      .then((blob) => {
        if (!ativo) return;
        criado = URL.createObjectURL(blob);
        setUrl(criado);
      })
      .catch((e: unknown) => ativo && setErro(mensagemDoErro(e)));
    return () => {
      ativo = false;
      if (criado) URL.revokeObjectURL(criado);
    };
  }, [crianca.id, exameId, tentativa]);

  const pdf = exame?.tipo === 'PDF';

  return (
    <Dialog
      open={exame !== null}
      onClose={onFechar}
      fullScreen
      aria-labelledby="exame-titulo"
      slotProps={{ paper: { sx: { bgcolor: visor.fundo, color: visor.texto } } }}
    >
      {exame && (
        <Stack sx={{ height: '100%' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: { xs: 1, sm: 2 }, py: 1 }}>
            <Box sx={{ minWidth: 0, flex: 1, pl: 1 }}>
              <Typography id="exame-titulo" sx={{ fontWeight: 700 }} noWrap>
                {exame.titulo}
              </Typography>
              <Typography variant="body2" sx={{ color: visor.textoSuave }} noWrap>
                {dataLonga(exame.data)}
                {exame.observacao ? ` · ${exame.observacao}` : ''}
              </Typography>
            </Box>
            {url && (
              <Dica title="Baixar">
                <IconButton
                  component="a"
                  href={url}
                  download={exame.nomeArquivo}
                  aria-label="Baixar"
                  sx={{ color: visor.texto }}
                >
                  <DownloadRoundedIcon />
                </IconButton>
              </Dica>
            )}
            {crianca.podeEditar && (
              <>
                <Dica title="Editar">
                  <IconButton onClick={() => onEditar(exame)} aria-label="Editar" sx={{ color: visor.texto }}>
                    <EditOutlinedIcon />
                  </IconButton>
                </Dica>
                <Dica title="Excluir">
                  {/* span: o Tooltip precisa de um filho que receba eventos mesmo com o botão desativado */}
                  <span>
                    <IconButton
                      onClick={() => onExcluir(exame)}
                      disabled={excluindo}
                      aria-label="Excluir"
                      sx={{ color: visor.texto }}
                    >
                      <DeleteOutlineRoundedIcon />
                    </IconButton>
                  </span>
                </Dica>
              </>
            )}
            <IconButton onClick={onFechar} aria-label="Fechar" sx={{ color: visor.texto }}>
              <CloseIcon />
            </IconButton>
          </Stack>

          <Stack direction="row" sx={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', p: 1 }}>
            {erro ? (
              <Alert
                severity="error"
                action={
                  <Button color="inherit" size="small" onClick={() => setTentativa((t) => t + 1)}>
                    Tentar de novo
                  </Button>
                }
              >
                {erro}
              </Alert>
            ) : !url ? (
              <CircularProgress aria-label="Carregando o exame" sx={{ color: visor.texto }} />
            ) : !pdf ? (
              <Box
                component="img"
                src={url}
                alt={exame.titulo}
                sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            ) : toque ? (
              <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', px: 2 }}>
                <PictureAsPdfOutlinedIcon sx={{ fontSize: 72, color: cor.rosa }} />
                <Typography>{exame.nomeArquivo}</Typography>
                <Button
                  variant="contained"
                  startIcon={<OpenInNewRoundedIcon />}
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener"
                >
                  Abrir PDF
                </Button>
              </Stack>
            ) : (
              <Box
                component="iframe"
                src={url}
                title={exame.titulo}
                sx={{ width: '100%', height: '100%', border: 0, bgcolor: visor.branco, borderRadius: 1 }}
              />
            )}
          </Stack>
        </Stack>
      )}
    </Dialog>
  );
}
