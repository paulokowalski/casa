import { useState, useCallback } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { crescimentoApi } from '../../services/crescimento';
import { AlbumDialog } from './AlbumDialog';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { acento, cor } from './estilo';
import { useCarregar } from './useCarregar';
import type { Lugar } from '../../types/crescimento';
import type { PropsAba } from '.';
import { CartaoDoLugar } from './CartaoDoLugar';
import { resumoDoAlbum, separarPrimeirasVezes } from './paginaDoAlbum';

function Secao({
  titulo,
  subtitulo,
  children,
}: Readonly<{ titulo: string; subtitulo?: string; children: React.ReactNode }>) {
  return (
    <Box component="section" sx={{ mb: 3 }}>
      <Typography component="h2" variant="h4" sx={{ mb: 0.25 }}>
        {titulo}
      </Typography>
      {subtitulo && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {subtitulo}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 1.5 }}>
        {children}
      </Box>
    </Box>
  );
}

export function AlbumTela({ crianca, versao, alterou }: Readonly<PropsAba>) {
  const {
    dados: album,
    erro,
    recarregar,
  } = useCarregar(
    useCallback(() => crescimentoApi.album(crianca.id), [crianca.id]),
    versao,
  );
  const [aberto, setAberto] = useState<{ lugar: Lugar | null } | null>(null);
  const forte = acento(crianca.sexo).forte;

  if (erro && !album) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!album) return <Carregando />;

  const { feitas, faltam } = separarPrimeirasVezes(album.primeirasVezes);
  const abrir = (l: Lugar) =>
    crianca.podeEditar || l.situacao === 'FEITO' ? () => setAberto({ lugar: l }) : undefined;
  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {resumoDoAlbum(album)}
      </Typography>
      <Secao titulo="Mêsversários" subtitulo="Uma foto por mês, do nascimento ao primeiro ano e além.">
        {album.mesversarios.map((l, i) => (
          <CartaoDoLugar key={l.chave} lugar={l} indice={i} onClick={abrir(l)} forte={forte} />
        ))}
      </Secao>
      <Secao titulo="Primeiras vezes" subtitulo={faltam.length > 0 ? 'Toque numa delas quando acontecer.' : undefined}>
        {feitas.map((l, i) => (
          <CartaoDoLugar key={l.chave} lugar={l} indice={i + 2} onClick={abrir(l)} forte={forte} />
        ))}
      </Secao>
      {faltam.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: -1.5, mb: 3 }}>
          {faltam.map((l) => (
            <Box
              key={l.chave}
              component="button"
              type="button"
              onClick={abrir(l)}
              disabled={!crianca.podeEditar}
              sx={{
                border: `1px dashed ${cor.rosa}`,
                bgcolor: cor.papel,
                color: cor.tinta,
                borderRadius: 999,
                px: 1.5,
                py: 0.75,
                font: 'inherit',
                fontSize: '0.8125rem',
                cursor: crianca.podeEditar ? 'pointer' : 'default',
                '&:hover': { bgcolor: cor.rosaClaro },
              }}
            >
              {l.titulo}
            </Box>
          ))}
        </Stack>
      )}
      <Secao titulo="Momentos especiais" subtitulo="Batizado, primeira viagem, visita dos avós...">
        {album.especiais.map((l, i) => (
          <CartaoDoLugar key={l.chave} lugar={l} indice={i + 4} onClick={abrir(l)} forte={forte} />
        ))}
        {crianca.podeEditar && (
          <Stack
            component="button"
            type="button"
            onClick={() => setAberto({ lugar: null })}
            spacing={0.5}
            sx={{
              border: `2px dashed ${cor.lilas}`,
              borderRadius: 4,
              bgcolor: cor.lilasClaro,
              color: cor.lilasForte,
              font: 'inherit',
              fontWeight: 600,
              cursor: 'pointer',
              minHeight: 160,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AddRoundedIcon sx={{ fontSize: 32 }} />
            Novo momento
          </Stack>
        )}
      </Secao>
      <AlbumDialog
        crianca={crianca}
        aberto={aberto !== null}
        lugar={aberto?.lugar ?? null}
        onFechar={() => setAberto(null)}
        onSalvo={() => {
          setAberto(null);
          alterou();
        }}
      />
    </Box>
  );
}
