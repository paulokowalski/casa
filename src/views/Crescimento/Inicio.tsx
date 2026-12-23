import { useMemo, useState, useCallback } from 'react';
import { Box, Typography } from '@mui/material';
import { crescimentoApi } from '../../services/crescimento';
import { AlbumDialog } from './AlbumDialog';
import { CarrosselAlbum } from './CarrosselAlbum';
import { Bloco } from './componentes';
import { Visualizador } from './Visualizador';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { cor, fonte, visor as coresDoVisor } from './estilo';
import { dataCurta, primeiroNome } from './formato';
import { useCarregar } from './useCarregar';
import type { Album, Compromisso, ConsultaMarcada, Foto, Lugar, Marcos, Resumo } from '../../types/crescimento';
import type { PropsAba } from '.';
import { Grade } from '../../components/ui/Grade';
import { VamosBrincar } from './inicio/VamosBrincar';
import { VemAi } from './inicio/VemAi';
import { Capa } from './inicio/Capa';
import { Medidas } from './inicio/Medidas';
import { titulo } from './inicio/estilo';
import { separarConsultas, type AcaoDaConsulta } from './consultas/consultas';
import { ConsultasQuePassaram } from './consultas/ConsultasQuePassaram';
import { DialogosDaConsulta } from './consultas/DialogosDaConsulta';
import { RegistroDialog } from './RegistroDialog';

interface DadosInicio {
  resumo: Resumo;
  agenda: Compromisso[];
  album: Album;
  marcos: Marcos | null;
  consultas: ConsultaMarcada[];
}

export function Inicio({ crianca, versao, alterou, ir }: Readonly<PropsAba>) {
  const carregar = useCallback(async (): Promise<DadosInicio> => {
    const [resumo, agenda, album, marcos, consultas] = await Promise.all([
      crescimentoApi.resumo(crianca.id),
      crescimentoApi.agenda(crianca.id),
      crescimentoApi.album(crianca.id),
      // as brincadeiras são um extra: se os marcos falharem, a tela abre sem elas
      crescimentoApi.marcos(crianca.id).catch(() => null),
      crescimentoApi.consultas(crianca.id).catch(() => []),
    ]);
    return { resumo, agenda, album, marcos, consultas };
  }, [crianca.id]);
  const { dados, erro, recarregar } = useCarregar(carregar, versao);
  const [acao, setAcao] = useState<AcaoDaConsulta | null>(null);
  const [registrando, setRegistrando] = useState(false);
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const [visor, setVisor] = useState<{ lugar: Lugar; fotos: Foto[]; inicio: number } | null>(null);

  // abre as fotos da página do álbum em tela cheia, da primeira à última (a capa aparece enquanto as outras chegam)
  const verFotos = (l: Lugar) => {
    if (!l.capa) return;
    setVisor({ lugar: l, fotos: [l.capa], inicio: 0 });
    if (!l.registroId || l.quantidadeFotos < 2) return;
    crescimentoApi
      .registro(crianca.id, l.registroId)
      .then((r) => {
        if (r.fotos.length === 0) return;
        setVisor((v) => (v && v.lugar.chave === l.chave ? { ...v, fotos: r.fotos, inicio: 0 } : v));
      })
      .catch(() => undefined);
  };
  const nome = primeiroNome(crianca.nome);

  const lugarChamada = useMemo(
    () => dados?.album.mesversarios.find((l) => l.chave === dados.album.chamada?.chave) ?? null,
    [dados],
  );

  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return <Carregando />;
  const { resumo, agenda, album, marcos, consultas } = dados;
  const faixa = marcos?.faixas.find((f) => f.id === marcos.faixaAtualId) ?? null;

  return (
    <Grade colunas={1} sx={{ gap: 4, pb: 4 }}>
      {crianca.podeEditar && (
        <ConsultasQuePassaram passadas={separarConsultas(consultas).passadas} podeEditar agir={setAcao} />
      )}
      <Capa
        crianca={crianca}
        chamada={lugarChamada ? album.chamada : null}
        onChamada={lugarChamada ? () => setLugar(lugarChamada) : null}
      />

      <CarrosselAlbum album={album} onAbrir={verFotos} onVerTudo={() => ir('album')} parado={visor !== null} />

      {/* telas largas: medidas e resumo à esquerda, agenda e brincadeiras à direita */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 3fr) minmax(0, 2fr)' },
          gap: 4,
          alignItems: 'start',
        }}
      >
        <Grade colunas={1} sx={{ gap: 4, minWidth: 0 }}>
          <Medidas
            resumo={resumo}
            crianca={crianca}
            ir={ir}
            registrar={crianca.podeEditar ? () => setRegistrando(true) : null}
          />
        </Grade>

        <Grade colunas={{ xs: 1, md: 2, lg: 1 }} sx={{ gap: 2, alignItems: 'start', minWidth: 0 }}>
          <VemAi agenda={agenda} ir={ir} />
          {faixa && faixa.brincadeiras.length > 0 ? (
            <VamosBrincar faixa={faixa} nome={nome} ir={ir} />
          ) : (
            <Bloco fundo={cor.mentaClaro} onClick={() => ir('marcos')} sx={{ borderRadius: '26px', p: 2.25 }}>
              <Typography component="h2" sx={{ ...titulo, fontSize: '1.4rem' }}>
                Vamos brincar?
              </Typography>
              <Typography variant="body2" sx={{ color: cor.tintaSuave, fontWeight: 600 }}>
                Veja o que {nome} está aprendendo agora e brincadeiras para estimular.
              </Typography>
            </Bloco>
          )}
        </Grade>
      </Box>

      <DialogosDaConsulta crianca={crianca} acao={acao} fechar={() => setAcao(null)} alterou={alterou} />
      <RegistroDialog
        crianca={crianca}
        aberto={registrando}
        tipoInicial="PESAGEM"
        onFechar={() => setRegistrando(false)}
        onSalvo={() => {
          setRegistrando(false);
          alterou();
        }}
      />
      <AlbumDialog
        crianca={crianca}
        aberto={lugar !== null}
        lugar={lugar}
        onFechar={() => setLugar(null)}
        onSalvo={() => {
          setLugar(null);
          alterou();
        }}
      />
      <Visualizador
        fotos={visor?.fotos ?? []}
        inicio={visor?.inicio ?? 0}
        aberto={visor !== null}
        onFechar={() => setVisor(null)}
        legenda={
          visor && (
            <Box sx={{ mb: 0.5 }}>
              <Typography sx={{ fontFamily: fonte.mao, fontSize: '1.9rem', lineHeight: 1 }}>
                {visor.lugar.titulo}
              </Typography>
              <Typography variant="body2" sx={{ color: coresDoVisor.textoMedio }}>
                {dataCurta(visor.lugar.data ?? visor.lugar.dataPrevista)}
                {visor.lugar.texto ? ` · ${visor.lugar.texto}` : ''}
              </Typography>
            </Box>
          )
        }
      />
    </Grade>
  );
}
