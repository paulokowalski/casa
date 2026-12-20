import { useRef, useState } from 'react';
import { Alert, Box, CircularProgress, IconButton, LinearProgress, Stack, Typography } from '@mui/material';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import CloseIcon from '@mui/icons-material/Close';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import { Dica } from '../../components/ui/Dica';
import { crescimentoApi } from '../../services/crescimento';
import { Miniatura } from './componentes';
import { cor, visor } from './estilo';
import { adicionarSemRepetir, avisoDeFotosDemais, tirarFoto, usarComoCapa } from './navegacaoDasFotos';
import type { Foto } from '../../types/crescimento';
import { mensagemDoErro } from '../../utils/erros';

export function SeletorFotos({
  criancaId,
  fotos,
  onChange,
  novas,
  comCapa,
  onEnviando,
}: Readonly<{
  criancaId: string;
  fotos: Foto[];
  onChange: (fotos: Foto[]) => void;
  novas: React.MutableRefObject<Set<string>>;
  comCapa?: boolean;
  onEnviando?: (enviando: boolean) => void;
}>) {
  const input = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState<{ feitas: number; total: number } | null>(null);
  const [erros, setErros] = useState<string[]>([]);
  const atual = useRef(fotos);
  atual.current = fotos;

  async function enviar(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const lista = Array.from(arquivos);
    const fotosDemais = avisoDeFotosDemais(atual.current.length, lista.length);
    if (input.current) input.current.value = '';
    if (fotosDemais) {
      setErros([fotosDemais]);
      return;
    }
    setErros([]);
    setEnviando({ feitas: 0, total: lista.length });
    onEnviando?.(true);
    const problemas: string[] = [];
    try {
      for (const [n, arq] of lista.entries()) {
        try {
          const f = await crescimentoApi.enviarFoto(criancaId, arq);
          if (!f.jaExistia) novas.current.add(f.id);
          const comANova = adicionarSemRepetir(atual.current, f);
          if (comANova !== atual.current) onChange(comANova);
        } catch (e) {
          problemas.push(mensagemDoErro(e, String(e)));
        }
        setEnviando({ feitas: n + 1, total: lista.length });
      }
    } finally {
      setEnviando(null);
      onEnviando?.(false);
    }
    setErros(problemas);
  }

  const capa = fotos.length - 1;
  return (
    <Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 1 }}>
        {fotos.map((f, i) => (
          <Box key={f.id} sx={{ position: 'relative' }}>
            <Miniatura foto={f} />
            <IconButton
              size="small"
              aria-label="Tirar esta foto"
              onClick={() => onChange(tirarFoto(fotos, f.id))}
              sx={{ position: 'absolute', top: 2, right: 2, bgcolor: visor.selo, p: 0.25 }}
            >
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
            {comCapa && fotos.length > 1 && (
              <Dica title={i === capa ? 'Capa' : 'Usar como capa'}>
                <IconButton
                  size="small"
                  aria-label={i === capa ? 'Capa' : 'Usar como capa'}
                  onClick={() => onChange(usarComoCapa(fotos, f))}
                  sx={{ position: 'absolute', bottom: 2, right: 2, bgcolor: visor.selo, p: 0.25 }}
                >
                  {i === capa ? (
                    <StarRoundedIcon sx={{ fontSize: 18, color: cor.amareloForte }} />
                  ) : (
                    <StarBorderRoundedIcon sx={{ fontSize: 18 }} />
                  )}
                </IconButton>
              </Dica>
            )}
          </Box>
        ))}
        <Stack
          component="button"
          type="button"
          disabled={Boolean(enviando)}
          onClick={() => input.current?.click()}
          spacing={0.5}
          sx={{
            aspectRatio: '1 / 1',
            borderRadius: 2,
            border: `2px dashed ${cor.rosa}`,
            bgcolor: cor.rosaClaro,
            color: cor.rosaForte,
            cursor: 'pointer',
            alignItems: 'center',
            justifyContent: 'center',
            font: 'inherit',
            fontSize: '0.75rem',
            fontWeight: 600,
            '&:focus-visible': { outline: `3px solid ${cor.lilas}` },
          }}
        >
          {enviando ? <CircularProgress size={22} sx={{ color: cor.rosaForte }} /> : <AddPhotoAlternateOutlinedIcon />}
          {enviando ? `${enviando.feitas}/${enviando.total}` : 'Fotos'}
        </Stack>
      </Box>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => enviar(e.target.files)} />
      {enviando && (
        <LinearProgress
          variant="determinate"
          value={(enviando.feitas / enviando.total) * 100}
          sx={{ mt: 1, borderRadius: 1 }}
          aria-label="Enviando fotos"
        />
      )}
      {comCapa && fotos.length > 1 && (
        <Typography variant="caption" sx={{ display: 'block', mt: 0.75 }}>
          A foto com estrela é a capa no álbum.
        </Typography>
      )}
      {erros.map((e) => (
        <Alert key={e} severity="warning" sx={{ mt: 1 }}>
          {e}
        </Alert>
      ))}
    </Box>
  );
}
